import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin the one-foot ground seams and their displayed contacts.
 *
 * Scenarios:
 * 1. Push from a still right plant through its ball into an airborne coast.
 * 2. Absorb a downward approach on one fixed sole and stop on it.
 * 3. Refuse a second bearing foot at takeoff and a displaced landing target.
 */
export async function test_motions_authoring_flight_one_foot_transitions(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const { bone, flexion, abduction, twist } of standing.entry.pose.joints)
    joints[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
  joints.leftUpperLeg = [30, 0, 0];
  joints.leftLowerLeg = [75, 0, 0];
  const posture: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    joints,
    limbs: {},
  };
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const entered: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(posture),
  );
  const sole: IAutoMovieVector3 = site(entered, "soleRight");
  const ball: IAutoMovieVector3 = site(entered, "ballRight");

  const bound: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture,
      supports: [
        {
          kind: "plant",
          part: "rightFoot",
          support: { kind: "ground", height: sole.y },
        },
      ],
    },
  );
  const context: IAutoMovieMotionHumanActionContext = {
    ...bound,
    entry: {
      ...bound.entry,
      feet: {
        ...bound.entry.feet,
        left: { ...bound.entry.feet.left, planted: false },
      },
    },
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "push", length: 0.4, fixed: true, event: false },
      { name: "flight", length: 0.2, fixed: true, event: false },
    ],
  });
  const departure: IAutoMovieVector3 = { x: 0, y: 0.55, z: 0.08 };
  const push = {
    phases,
    start: "start",
    time: "flight",
    feet: "right",
    velocity: departure,
    depth: 36,
    arms: false,
  } as const;
  const launched: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.takeoff(
    context,
    push,
  );
  const coast: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.arc(
    AutoMovieMotionHumanAuthoring.over(context, [launched]),
    { phases, start: "flight", end: "end", gravity: 0, velocity: departure },
  );
  const launchRead = prepareRead(context, phases, launched, [coast]);
  const release: number = phases.time("flight");
  const dt: number = 0.0001;
  const bearing: IAutoMovieResolvedBones = at(launchRead, release / 4);
  const rolling: IAutoMovieResolvedBones = at(launchRead, 3 * release / 4);
  const nearRelease: IAutoMovieResolvedBones = at(launchRead, release - dt);
  TestValidator.equals(
    "only the right foot bears and releases",
    {
      windows: launched.contacts.map(({ part, kind }) => [part, kind]),
      events: launched.events.map(({ name, time }) => [name, time]),
      end: launched.ends?.kind,
    },
    {
      windows: [
        ["rightFoot", "plant"],
        ["rightFoot", "pivot"],
      ],
      events: [["takeoff", release]],
      end: "airborne",
    },
  );
  TestValidator.predicate("the right sole then its ball holds and the left foot clears", (
    vclose(site(bearing, "soleRight"), sole, AutoMovieEngineFilmTolerance.SITE) &&
    vclose(site(rolling, "ballRight"), ball, AutoMovieEngineFilmTolerance.SITE) &&
    site(bearing, "toeLeft").y > sole.y + AutoMovieEngineFilmTolerance.RIGID &&
    site(rolling, "heelRight").y > site(entered, "heelRight").y + 0.01
  ));
  const heelTurn: number = (AutoMovieEngineQuaternion.angle(
    entered[AutoMovieEngineBoneIndex.rightFoot]!.worldRotation,
    nearRelease[AutoMovieEngineBoneIndex.rightFoot]!.worldRotation,
  ) * 180) / Math.PI;
  const toeTurn: number = (AutoMovieEngineQuaternion.angle(
    toeRotation(entered),
    toeRotation(nearRelease),
  ) * 180) / Math.PI;
  TestValidator.predicate("the metatarsal joint clears the toe while the ball stays fixed", (
    heelTurn > 30 && toeTurn > heelTurn &&
    [rolling, nearRelease, at(launchRead, release)].every((sample) => (
      vclose(site(sample, "ballRight"), ball, AutoMovieEngineFilmTolerance.SITE) &&
      site(sample, "toeRight").y >= sole.y - AutoMovieEngineFilmTolerance.RIGID
    ))
  ));
  TestValidator.predicate("the takeoff and coast carry the same outgoing tangent", (
    vclose(rate(launchRead, release - dt, release), departure, 0.003) &&
    vclose(rate(launchRead, release, release + dt), departure, 0.003)
  ));
  TestValidator.equals("a second bearing foot refuses a single-foot push", captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanFlight.takeoff(bound, push),
  )?.axis, "feet");

  const incoming: IAutoMovieVector3 = { x: 0, y: -1.1, z: 0.08 };
  const falling: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture,
      velocity: incoming,
      base: { kind: "airborne" },
      supports: [],
    },
  );
  const landingPhases = AutoMovieMotionHumanPhases.sequence(falling, {
    phases: [{ name: "recover", length: 0.85, fixed: true, event: false }],
  });
  const target = {
    type: "world",
    transform: {
      position: sole,
      rotation: entered[AutoMovieEngineBoneIndex.rightFoot]!.worldRotation,
    },
  } as const;
  const touch = {
    phases: landingPhases,
    time: "start",
    end: "end",
    feet: "right",
    depth: 36,
    target: { right: target },
  } as const;
  const landed: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.land(
    falling,
    touch,
  );
  const landingRead = prepareRead(falling, landingPhases, landed);
  TestValidator.equals(
    "only the right foot plants from touchdown through recovery",
    {
      windows: landed.contacts.map(({ part, kind, start, end }) => [
        part,
        kind,
        start,
        end,
      ]),
      events: landed.events.map(({ name, time }) => [name, time]),
      end: landed.ends?.kind,
    },
    {
      windows: [["rightFoot", "plant", 0, 1]],
      events: [
        ["touchdown", 0],
        ["stood", landingPhases.end],
      ],
      end: "standing",
    },
  );
  const absorbed: IAutoMovieResolvedBones = at(landingRead, 0.14);
  const settled: IAutoMovieResolvedBones = at(landingRead, landingPhases.end);
  TestValidator.predicate("landing retains the incoming rate, fixes its sole and stops", (
    vclose(rate(landingRead, 0, dt), incoming, 0.003) &&
    landingRead(0.14).root.y < landingRead(0).root.y &&
    vclose(site(absorbed, "soleRight"), sole, AutoMovieEngineFilmTolerance.SITE) &&
    vclose(site(settled, "soleRight"), sole, AutoMovieEngineFilmTolerance.SITE) &&
    site(absorbed, "toeRight").y >= sole.y - AutoMovieEngineFilmTolerance.RIGID &&
    site(absorbed, "toeLeft").y > sole.y + AutoMovieEngineFilmTolerance.RIGID &&
    vclose(rate(landingRead, landingPhases.end - dt, landingPhases.end), { x: 0, y: 0, z: 0 }, 0.003)
  ));
  TestValidator.equals("a missed single-foot landing target is refused", captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanFlight.land(falling, { ...touch, target: { right: {
      ...target,
      transform: { ...target.transform, position: { ...sole, x: sole.x + 0.1 } },
    } } }),
  )?.axis, "target");

  function at(read: (time: number) => IAutoMovieMotionHumanPosture, time: number): IAutoMovieResolvedBones {
    return body.poseResolution.resolveMap(display(read(time)));
  }

  function site(bones: IAutoMovieResolvedBones, socket: AutoMovieHumanoidSocket): IAutoMovieVector3 {
    const frame = body.surfaces.sockets[socket];
    const bone = bones[AutoMovieEngineBoneIndex[frame.bone]]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, frame.point),
    );
  }

  function toeRotation(bones: IAutoMovieResolvedBones): IAutoMovieQuaternion {
    return AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(
        bones[AutoMovieEngineBoneIndex.rightFoot]!.worldRotation,
      ),
      bones[AutoMovieEngineBoneIndex.rightToes]!.worldRotation,
    );
  }
}

function prepareRead<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  base: IAutoMovieMotionHumanPreparedPart,
  parts: readonly IAutoMovieMotionHumanPreparedPart[] = [],
): (time: number) => IAutoMovieMotionHumanPosture {
  const action = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts,
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, action);
  return (time: number): IAutoMovieMotionHumanPosture => read(
    time,
    [],
    undefined,
    context.entry.posture,
  );
}

function rate(
  read: (time: number) => IAutoMovieMotionHumanPosture,
  start: number,
  end: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(read(end).root, read(start).root),
    1 / (end - start),
  );
}
