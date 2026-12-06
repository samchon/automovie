import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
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
 * Read an authored wire route through the public base and evaluator.
 *
 * Scenarios:
 * 1. Unequal chords and a repeated waypoint share one distance clock. The
 *    action holds its entry before the window and its endpoint afterward.
 * 2. The heel rises while the ball holds its place at takeoff; the turn
 *    begins after the release and aligns with the horizontal travel.
 * 3. Both feet reach the floor and hold while the root rests after landing.
 * 4. A one-point route, a reversed window and an off-height landing refuse
 *    at their respective inputs.
 */
export async function test_motions_authoring_base_fly(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const origin: IAutoMovieVector3 = standing.entry.posture.root;
  const airborne: IAutoMovieMotionHumanActionContext = {
    ...standing,
    entry: {
      ...standing.entry,
      base: { kind: "airborne" },
      feet: {
        left: { ...standing.entry.feet.left, planted: false },
        right: { ...standing.entry.feet.right, planted: false },
      },
      supports: [],
    },
  };
  const phases = AutoMovieMotionHumanPhases.sequence(standing, {
    phases: [
      { name: "hold", length: 0.25, fixed: true },
      { name: "flight", length: 2, fixed: true },
      { name: "rest", length: 0.25, fixed: true },
    ],
  });
  const corner: IAutoMovieVector3 = { ...origin, y: origin.y + 1 };
  const end: IAutoMovieVector3 = { ...corner, x: origin.x + 3 };
  const flight = {
    phases,
    route: [origin, corner, corner, end],
    start: "flight",
    end: "rest",
  } satisfies IAutoMovieMotionHumanBase.IFly<"start" | "hold" | "flight" | "rest" | "end">;
  const air: IAutoMovieMotionHumanPrepared = plan(airborne, flight);
  const airAt = prepareRead(air);
  TestValidator.equals(
    "airborne base and no invented contacts",
    [air.ends?.kind, air.contacts],
    ["airborne", []],
  );
  const positions: readonly (readonly [number, IAutoMovieVector3])[] = [
    [2.375, end],
    [0.125, origin],
    [1.25, { ...corner, x: origin.x + 1 }],
    [0.75, { ...origin, y: origin.y + 0.4140625 }],
    [0.25, origin],
    [1.75, { ...corner, x: origin.x + 2.5859375 }],
  ];
  for (const [time, point] of positions)
    TestValidator.predicate(
      `root follows the single distance clock at ${time}s`,
      vclose(airAt(time).root, point, AutoMovieEngineFilmTolerance.REFINEMENT),
    );

  const lift: IAutoMovieMotionHumanPrepared = plan(standing, {
    ...flight,
    route: [origin, { ...origin, x: origin.x + 1, y: origin.y + 5 }],
  });
  const liftAt = prepareRead(lift);
  const departure: number = event(lift, "release");
  TestValidator.predicate("the heel pivots up under a planted ball before release",
    foot(liftAt(departure - 1e-6), "heelLeft").y > foot(liftAt(0.25), "heelLeft").y + 0.001 &&
      vclose(foot(liftAt(departure - 1e-6), "ballLeft"), foot(liftAt(0.25), "ballLeft"), AutoMovieEngineFilmTolerance.SITE),
  );
  TestValidator.predicate("heading stays on the plant and turns in the air",
    nclose(liftAt(departure - 1e-6).yaw, 0, 1e-5) &&
      nclose(liftAt(0.75).yaw, 90, 1e-5),
  );

  const target: IAutoMovieVector3 = { ...origin, z: origin.z + 0.5 };
  const landed: IAutoMovieMotionHumanPrepared = plan(airborne, {
    ...flight,
    route: [origin, corner, target],
    land: true,
  });
  const landAt = prepareRead(landed);
  const touch: number = event(landed, "land");
  TestValidator.equals(
    "landing changes the carried base to standing",
    landed.ends?.kind,
    "standing",
  );
  TestValidator.equals(
    "an airborne entry adds only the two landing contacts",
    landed.contacts.map(({ part }) => part),
    ["leftFoot", "rightFoot"],
  );
  TestValidator.predicate(
    "both plants hold from landing through the end",
    landed.contacts.every(
      ({ start, end }) => nclose(start * landed.end, touch, 1e-12) && end === 1,
    ),
  );
  const touchPose: IAutoMovieMotionHumanPosture = landAt(touch);
  const heldPose: IAutoMovieMotionHumanPosture = landAt(2.375);
  TestValidator.predicate("the root rests at the exact route endpoint at landing",
    vclose(touchPose.root, target, AutoMovieEngineFilmTolerance.REFINEMENT) &&
      vclose(heldPose.root, target, AutoMovieEngineFilmTolerance.REFINEMENT),
  );
  for (const socket of ["ballLeft", "ballRight"] as const) {
    const placed: IAutoMovieVector3 = foot(touchPose, socket);
    TestValidator.predicate(`${socket} touches the floor and stays there`,
      nclose(placed.y, 0, AutoMovieEngineFilmTolerance.SITE) &&
        vclose(foot(heldPose, socket), placed, AutoMovieEngineFilmTolerance.SITE),
    );
  }

  TestValidator.equals("one point", refusal({ ...flight, route: [origin] }), [
    "parameter",
    "route",
  ]);
  TestValidator.equals(
    "reversed window",
    refusal({ ...flight, start: "rest", end: "flight" }),
    ["parameter", "end"],
  );
  TestValidator.equals(
    "off-height landing",
    refusal({ ...flight, land: true }),
    ["parameter", "land"],
  );

  function plan<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IFly<Instant>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: props.phases,
      base: AutoMovieMotionHumanBase.fly(context, props),
      parts: [],
    });
  }
  function prepareRead(
    prepared: IAutoMovieMotionHumanPrepared,
  ): (time: number) => IAutoMovieMotionHumanPosture {
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, prepared);
    return (time) => read(time, [], undefined, standing.entry.posture);
  }
  function event(prepared: IAutoMovieMotionHumanPrepared, name: string): number {
    return prepared.events.find((item) => item.name === name)!.time;
  }
  function foot(
    posture: IAutoMovieMotionHumanPosture,
    name: "ballLeft" | "ballRight" | "heelLeft",
  ): IAutoMovieVector3 {
    const site: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets[name];
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const demand = body.poseResolution.prepareBones([site.bone]);
    const bone: IAutoMovieResolvedBone = demand.map(
      display(posture),
    )[AutoMovieEngineBoneIndex[site.bone]]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, site.point),
    );
  }
  function refusal<Instant extends string>(
    props: IAutoMovieMotionHumanBase.IFly<Instant>,
  ): readonly (string | undefined)[] {
    const caught: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => AutoMovieMotionHumanBase.fly(airborne, props),
    );
    return [caught?.kind, caught?.axis];
  }
}
