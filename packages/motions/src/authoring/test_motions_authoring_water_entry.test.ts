import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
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
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins the first descending wrist crossing from a declared launch support.
 *
 * Scenarios:
 * 1. Read a named bearing plane once at the action's film origin.
 * 2. Use an asymmetric entry key to pick the leading wrist and place its pose.
 * 3. Keep one timed event, the velocity and both foot releases on one clock.
 * 4. Display the terminal airborne path and carry the same pose and velocity into immersion.
 * 5. Refuse an early line-up, a shallow stop, an unknown support and an unreachable crossing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify support binding, crossing, clock and refusal behavior.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the exported Flight command on a stored body and an in-memory launch prop and composes and displays the returned part.
 * @evidence contracts/development/testing.md#independent-expectations The key offsets and constant-acceleration equations predict positions within one nanometre. One-sided position differences bound the displayed entry rates within 0.1 mm/s.
 */
export async function test_motions_authoring_water_entry(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const height: number = 1.8;
  const offset: number = 6;
  const reads: number[] = [];
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: height - 0.125, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "board",
    frame,
    points: {
      deck: { point: { x: 0, y: 0.125, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
    },
    motion: (film: number): IAutoMovieRigidTransform => {
      reads.push(film);
      return frame;
    },
  };
  const support: IAutoMovieMotionHumanFlight.IWaterEntry["support"] = {
    kind: "prop",
    subject: "board",
    point: "deck",
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      at: { x: 0, y: height, z: 0 },
      offset,
      props: [prop],
      supports: [
        { part: "leftFoot", kind: "plant", support },
        { part: "rightFoot", kind: "plant", support },
      ],
    },
  );
  const takeoff: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    joints: {},
    limbs: {},
  };
  const shape: IAutoMovieMotionHumanPosture = {
    ...takeoff,
    pitch: 176,
    joints: {
      leftUpperArm: [173, 7, 0],
      rightUpperArm: [173, 7, 0],
      leftLowerArm: [70, 0, 0],
      rightLowerArm: [5, 0, 0],
    },
  };
  const props: IAutoMovieMotionHumanFlight.IWaterEntry = {
    support,
    water: 0.25,
    release: 0.4,
    takeoff,
    shape,
    velocity: { x: 0.75, y: 2.4, z: 1.25 },
    gravity: 8,
  };
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const takeoffBones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(takeoff),
  );
  const shapeBones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(shape),
  );
  const origin: IAutoMovieVector3 =
    takeoffBones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const wrist: IAutoMovieVector3 =
    shapeBones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  const shapeHips: IAutoMovieVector3 =
    shapeBones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const wristOffset: number = wrist.y - shapeHips.y;
  const drop: number = origin.y + wristOffset - props.water;
  const gravity: number = props.gravity!;
  const duration: number =
    (props.velocity.y + Math.sqrt(props.velocity.y ** 2 + 2 * gravity * drop)) /
    gravity;
  function hipsAfter(seconds: number): IAutoMovieVector3 {
    return {
      x: origin.x + props.velocity.x * seconds,
      y: origin.y + props.velocity.y * seconds - (gravity * seconds ** 2) / 2,
      z: origin.z + props.velocity.z * seconds,
    };
  }
  const prepared: IAutoMovieMotionHumanFlight.IWaterEntryPrepared =
    AutoMovieMotionHumanFlight.prepareWaterEntry(context, props);
  const bracket = "bracket" in prepared ? prepared.bracket : undefined;
  TestValidator.predicate(
    "the flight hit bracket encloses the descending wrist crossing on the action clock",
    typeof bracket === "object" &&
      bracket !== null &&
      "start" in bracket &&
      typeof bracket.start === "number" &&
      "end" in bracket &&
      typeof bracket.end === "number" &&
      bracket.start <= props.release + duration + 1e-12 &&
      bracket.end >= props.release + duration - 1e-12 &&
      bracket.start <= prepared.time &&
      prepared.time <= bracket.end &&
      bracket.end - bracket.start <= 1e-9,
  );
  const placed: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(prepared.posture),
  );
  const tolerance: number = 1e-9;
  TestValidator.equals(
    "the right wrist leads the bent left arm",
    prepared.hand,
    "rightHand",
  );
  TestValidator.predicate(
    "the entry posture places the leading wrist on the water plane",
    nclose(prepared.point.y, props.water, tolerance) &&
      vclose(
        placed[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
        prepared.point,
        tolerance,
      ) &&
      placed[AutoMovieEngineBoneIndex.leftHand]!.worldPosition.y > props.water,
  );
  TestValidator.predicate(
    "one entry event and two foot plants share the action clock",
    prepared.event.name === "waterEntry" &&
      prepared.event.time === prepared.time &&
      nclose(
        prepared.event.time,
        props.release + duration,
        tolerance,
      ) &&
      prepared.contacts.length === 2 &&
      prepared.contacts.every(
        (contact) =>
          contact.start === 0 &&
          contact.support.kind === "prop" &&
          contact.support.point === "deck" &&
          nclose(contact.end * prepared.time, props.release, tolerance),
      ),
  );
  TestValidator.predicate(
    "entry has the ballistic hips position and downward velocity",
    vclose(prepared.hips, hipsAfter(duration), tolerance) &&
      vclose(
        prepared.velocity,
        {
          x: props.velocity.x,
          y: props.velocity.y - gravity * duration,
          z: props.velocity.z,
        },
        tolerance,
      ) &&
      prepared.velocity.y < 0,
  );
  TestValidator.predicate(
    "parabola samples replay on action seconds",
    vclose(
      prepared.hipsAt(props.release + duration / 2),
      hipsAfter(duration / 2),
      tolerance,
    ) &&
      vclose(prepared.hipsAt(props.release), origin, tolerance),
  );

  const markers = [
    "hips",
    "head",
    "leftHand",
    "rightHand",
    "leftFoot",
    "rightFoot",
  ] as const;
  const lineUp: number = props.release + duration / 2;
  const impact: number = props.release + duration;
  const entryVelocity: IAutoMovieVector3 = {
    ...props.velocity,
    y: props.velocity.y - gravity * duration,
  };
  const highest: number = Math.max(
    ...markers.map((marker): number =>
      shapeBones[AutoMovieEngineBoneIndex[marker]]!.worldPosition.y,
    ),
  );
  const braking: number = (2 * (highest - wrist.y + 0.2)) / -entryVelocity.y;
  const shallow: number = (highest - wrist.y) / -entryVelocity.y;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: lineUp, fixed: true, event: false },
      {
        name: "linedUp",
        length: impact - lineUp + shallow,
        fixed: true,
        event: false,
      },
      {
        name: "shallowStop",
        length: braking - shallow,
        fixed: true,
        event: false,
      },
      { name: "stopped", length: 0.25, fixed: true, event: false },
    ],
  });
  const part: IAutoMovieMotionHumanPreparedPart = prepared.prepareImmersion({
    phases,
    start: "linedUp",
    stop: "stopped",
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: part,
    parts: [],
    decisive: "waterEntry",
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  function bonesAt(t: number): IAutoMovieResolvedBones {
    return body.poseResolution.resolveMap(
      display(read(t, [], undefined, context.entry.posture)),
    );
  }
  const entryBones: IAutoMovieResolvedBones = bonesAt(prepared.time);
  TestValidator.predicate(
    "the displayed line-up follows the ballistic hips and remains dry",
    [phases.time("linedUp"), (lineUp + impact) / 2].every((t): boolean => {
      const flightBones: IAutoMovieResolvedBones = bonesAt(t);
      return vclose(
        flightBones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
        hipsAfter(t - props.release),
        tolerance,
      ) && flightBones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition.y > props.water;
    }),
  );
  TestValidator.predicate(
    "all measured markers carry through the exact crossing pose",
    markers.every((marker): boolean => {
      const index: number = AutoMovieEngineBoneIndex[marker];
      return vclose(
        entryBones[index]!.worldPosition,
        placed[index]!.worldPosition,
        tolerance,
      );
    }),
  );
  const eps: number = 1e-5;
  const ahead: IAutoMovieResolvedBones = bonesAt(prepared.time + eps);
  const behind: IAutoMovieResolvedBones = bonesAt(prepared.time - eps);
  TestValidator.predicate(
    "the hips and wrist carry the incoming velocity into immersion",
    (["hips", "rightHand"] as const).every((marker): boolean => {
      const index: number = AutoMovieEngineBoneIndex[marker];
      const point: IAutoMovieVector3 = entryBones[index]!.worldPosition;
      return (
        vclose(rate(behind[index]!.worldPosition, point), entryVelocity, 1e-4) &&
        vclose(rate(point, ahead[index]!.worldPosition), entryVelocity, 1e-4)
      );
    }) && ahead[AutoMovieEngineBoneIndex.rightHand]!.worldPosition.y < props.water,
  );
  const stop: number = phases.time("stopped");
  const mid: IAutoMovieResolvedBones = bonesAt(impact + braking / 2);
  const stopped: IAutoMovieResolvedBones = bonesAt(stop);
  const held: IAutoMovieResolvedBones = bonesAt(stop + 0.1);
  const hipIndex: number = AutoMovieEngineBoneIndex.hips;
  TestValidator.predicate(
    "uniform braking carries the entry tangent and stops below the surface",
    vclose(
      mid[hipIndex]!.worldPosition,
      AutoMovieEngineVector3.addScaled(hipsAfter(duration), entryVelocity, (3 * braking) / 8),
      tolerance,
    ) &&
      vclose(
        stopped[hipIndex]!.worldPosition,
        AutoMovieEngineVector3.addScaled(hipsAfter(duration), entryVelocity, braking / 2),
        tolerance,
      ) &&
      vclose(
        rate(bonesAt(stop - eps)[hipIndex]!.worldPosition, stopped[hipIndex]!.worldPosition),
        { x: 0, y: 0, z: 0 },
        1e-4,
      ) &&
      markers.every((marker): boolean => {
        const index: number = AutoMovieEngineBoneIndex[marker];
        return (
          stopped[index]!.worldPosition.y < props.water &&
          vclose(stopped[index]!.worldPosition, held[index]!.worldPosition, tolerance)
        );
      }),
  );
  TestValidator.predicate(
    "the composed events use the measured crossing and the named stop",
    part.ends?.kind === "immersed" &&
      part.contacts.length === 0 &&
      motion.events.some((event): boolean =>
        event.name === "waterEntry" && event.time === prepared.time,
      ) &&
      motion.events.some((event): boolean =>
        event.name === "immersionStopped" && event.time === stop,
      ),
  );
  const early = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    prepared.prepareImmersion({ phases, start: "start", stop: "stopped" }),
  );
  const short = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    prepared.prepareImmersion({ phases, start: "linedUp", stop: "shallowStop" }),
  );
  TestValidator.equals(
    "line-up and minimum-depth refusals identify their axes",
    [early?.axis, short?.axis],
    ["start", "immersion duration"],
  );

  TestValidator.equals("the support is read once at film origin", reads, [
    offset,
  ]);

  const missing: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanFlight.prepareWaterEntry(context, {
        ...props,
        support: { kind: "prop", subject: "missing", point: "deck" },
      }),
  );
  TestValidator.equals("unknown support refusal", missing?.axis, "support");
  const unreachable: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanFlight.prepareWaterEntry(context, {
        ...props,
        takeoff: {
          ...takeoff,
          root: { ...takeoff.root, y: takeoff.root.y - drop - 0.2 },
        },
        velocity: { ...props.velocity, y: 0 },
      }),
  );
  TestValidator.equals(
    "a crossing above the apex is refused",
    unreachable?.axis,
    "launch apex above entry plane",
  );

  function rate(from: IAutoMovieVector3, to: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(to, from),
      1 / eps,
    );
  }
}
