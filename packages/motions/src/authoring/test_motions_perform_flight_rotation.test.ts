import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { jumpLandingHeading } from "../internal/jump/jumpLandingHeading";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const START: number = 1;
const END: number = 2;
const QUARTER: number = 1.25;
const GRAVITY: number = AutoMovieEngineGravity.STANDARD;
const LAUNCH: IAutoMovieVector3 = { x: 0.8, y: GRAVITY / 2, z: -0.4 };
const STEP: number = 1e-4;
const ROUNDING: number = 1e-8;
const ANGLE: number =
  (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180;

/**
 * A prepared somersault places the actual displayed mass centre on a ballistic
 * path and passes its displayed motion through a declared cut.
 *
 * Scenarios:
 *
 * 1. A delayed one-second flight shows a quarter turn and an inverted apex.
 *    The centre follows all three projectile coordinates at off-grid seconds.
 * 2. The display holds the stock stance until launch, keeps its joint angles
 *    through the turn, and holds the upright touchdown pose afterwards.
 * 3. Cutting to a stationary successor at the quarter turn preserves position,
 *    attitude and incoming translational and angular rates.
 * 4. An ordinary two-foot landing refuses a half somersault on `turns`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the delayed rotating flight, world mass centre, held endpoints, incoming rates and planted-landing refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plays an entered hold and Flight.rotate through the public performance chain, resolves mass from displayed bones, and compares displayed joint angles across the flight and holds and the displayed poses on both sides of a declared cut. Calls the ground jump's own landing gate.
 * @evidence contracts/development/testing.md#independent-expectations The displayed stock stance supplies the origin and straight-flight joints. Standard gravity and the supplied velocity give a one-second arc and its derivative. One rigid revolution gives the quarter and apex attitudes and a world angular rate of 2 pi about +X on both sides of the cut. A half revolution leaves the up axis inverted at touchdown.
 */
export async function test_motions_perform_flight_rotation(): Promise<void> {
  const actor: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body: await humanFixtureBody("m-average"),
    at: { x: 1, y: 0, z: -2 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const normal: AutoMovieMotionHumanPerformance = stage(actor, false);
  const pose: (t: number) => IAutoMoviePose = normal.pose(actor.subject);
  const centre = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
    actor.body.massModel,
  );
  function centreOf(frame: IAutoMoviePose): IAutoMovieVector3 {
    return centre(actor.body.poseResolution.resolveMap(frame));
  }
  const standing: IAutoMoviePose = pose(-0.5);
  const held: IAutoMoviePose = pose(0.5);
  const launch: IAutoMoviePose = pose(START);
  const apex: IAutoMoviePose = pose(1.5);
  const touchdown: IAutoMoviePose = pose(END);
  const late: IAutoMoviePose = pose(3);
  const origin: IAutoMovieVector3 = centreOf(held);
  const upright: IAutoMovieQuaternion = held.root!.rotation;
  for (const [t, frame] of [
    [START, launch],
    [1.5, apex],
    [1.125, pose(1.125)],
    [QUARTER, pose(QUARTER)],
    [1.875, pose(1.875)],
    [END, touchdown],
  ] as const) {
    const u: number = t - START;
    const expected: IAutoMovieVector3 = {
      x: origin.x + LAUNCH.x * u,
      y: origin.y + LAUNCH.y * u - (GRAVITY / 2) * u ** 2,
      z: origin.z + LAUNCH.z * u,
    };
    const actual: IAutoMovieVector3 = centreOf(frame);
    TestValidator.predicate(
      `the displayed mass centre at ${t} s is ${JSON.stringify(actual)}, ` +
        `expected ${JSON.stringify(expected)} from ${JSON.stringify(origin)}`,
      vclose(actual, expected, ROUNDING),
    );
  }
  checkJoints("held stance", held, standing);
  checkJoints("launch", launch, held);
  checkJoints("apex", apex, held);
  checkJoints("touchdown", touchdown, held);
  checkJoints("held touchdown", late, touchdown);
  const turnAboutX = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  });
  for (const [t, degrees] of [
    [QUARTER, 90],
    [1.5, 180],
  ] as const) {
    TestValidator.predicate(
      `the displayed somersault reaches ${degrees} degrees`,
      AutoMovieEngineQuaternion.angle(
        pose(t).root!.rotation,
        turnAboutX(degrees),
      ) <= ANGLE,
    );
  }
  TestValidator.predicate(
    "the early and late reads hold the nearest upright endpoint",
    AutoMovieEngineQuaternion.angle(standing.root!.rotation, upright) <= ANGLE &&
      AutoMovieEngineQuaternion.angle(launch.root!.rotation, upright) <= ANGLE &&
      AutoMovieEngineQuaternion.angle(touchdown.root!.rotation, upright) <=
        ANGLE &&
      AutoMovieEngineQuaternion.angle(late.root!.rotation, upright) <= ANGLE &&
      vclose(held.root!.translation, standing.root!.translation, ROUNDING) &&
      vclose(held.root!.translation, launch.root!.translation, ROUNDING) &&
      vclose(late.root!.translation, touchdown.root!.translation, ROUNDING),
  );
  TestValidator.predicate(
    "the displayed flight leaves and arrives at the ballistic rates",
    vclose(rate(origin, centreOf(pose(START + STEP))), LAUNCH, 0.001) &&
      vclose(
        rate(centreOf(pose(END - STEP)), centreOf(touchdown)),
        { ...LAUNCH, y: -LAUNCH.y },
        0.001,
      ),
  );

  const cut: AutoMovieMotionHumanPerformance = stage(actor, true);
  const read: (t: number) => IAutoMoviePose = cut.pose(actor.subject);
  const before: IAutoMoviePose = read(QUARTER - STEP);
  const at: IAutoMoviePose = read(QUARTER);
  const after: IAutoMoviePose = read(QUARTER + STEP);
  const flight: IAutoMoviePose = pose(QUARTER);
  const [source, successor] = cut.segments(actor.subject);
  TestValidator.equals(
    "the source really ends at the in-flight cut",
    [source?.end, successor?.entryTime, successor?.transition?.kind],
    [QUARTER, QUARTER, "inertialize"],
  );
  TestValidator.predicate(
    "the entered display matches the flying pose at the cut",
    vclose(at.root!.translation, flight.root!.translation, ROUNDING) &&
      AutoMovieEngineQuaternion.angle(at.root!.rotation, flight.root!.rotation) <=
        ANGLE,
  );
  const expectedRate: IAutoMovieVector3 = {
    ...LAUNCH,
    y: LAUNCH.y - GRAVITY * (QUARTER - START),
  };
  TestValidator.predicate(
    "the displayed cut retains the ballistic centre velocity",
    vclose(rate(centreOf(before), centreOf(at)), expectedRate, 0.02) &&
      vclose(rate(centreOf(at), centreOf(after)), expectedRate, 0.02),
  );
  TestValidator.predicate(
    "the cut retains the incoming angular rate and its direction",
    vclose(spin(before, at), { x: 2 * Math.PI, y: 0, z: 0 }, 0.02) &&
      vclose(spin(at, after), { x: 2 * Math.PI, y: 0, z: 0 }, 0.02),
  );

  const to: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  TestValidator.equals(
    "a two-foot landing accepts a full turn",
    jumpLandingHeading({ to, rotation: { somersault: 1 } }, 0),
    0,
  );
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    jumpLandingHeading({ to, rotation: { somersault: 0.5 } }, 0),
  );
  TestValidator.equals(
    "a half turn cannot plant upright",
    [refused?.kind, refused?.axis],
    ["parameter", "turns"],
  );
}

function stage(
  actor: IAutoMovieMotionHumanPerformer,
  cut: boolean,
): AutoMovieMotionHumanPerformance {
  const flying = AutoMovieMotionHumanChain.subject(actor.subject).play({
    name: "lead",
    template: flight,
    params: {},
  });
  const chain = cut
    ? flying
        .play({ name: "stop", template: hold, params: {} })
        .sync({ of: "tape", event: "cut" })
    : flying;
  return new AutoMovieMotionHumanPerformance({
    seed: "flight-rotation",
    performers: [actor],
    composition: chain.node,
    cues: { tape: [{ name: "cut", time: QUARTER }] },
  });
}

function flight(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  const wait = {
    name: "wait",
    length: START,
    fixed: true,
    event: false,
  } as const;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      wait,
      { name: "air", length: END - START, fixed: true, event: false },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, {
      phases: AutoMovieMotionHumanPhases.sequence(context, { phases: [wait] }),
    }),
    parts: [
      AutoMovieMotionHumanFlight.rotate(context, {
        phases,
        start: "air",
        end: "end",
        shape: "straight",
        somersaults: 1,
        velocity: LAUNCH,
      }),
    ],
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "stop", window: "anytime", blend: 0.25 }],
    }),
  });
}

function hold(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "hold", length: 1, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [],
  });
}

function checkJoints(
  label: string,
  actual: IAutoMoviePose,
  expected: IAutoMoviePose,
): void {
  const joints = new Map(actual.joints.map((joint) => [joint.bone, joint]));
  TestValidator.equals(
    `${label} joint count`,
    joints.size,
    expected.joints.length,
  );
  for (const target of expected.joints) {
    const joint = joints.get(target.bone);
    TestValidator.predicate(
      `${label} ${target.bone} is ${JSON.stringify(joint)}, ` +
        `expected ${JSON.stringify(target)}`,
      joint !== undefined &&
        nclose(joint.flexion ?? 0, target.flexion ?? 0, ROUNDING) &&
        nclose(joint.abduction ?? 0, target.abduction ?? 0, ROUNDING) &&
        nclose(joint.twist ?? 0, target.twist ?? 0, ROUNDING),
    );
  }
}

function spin(left: IAutoMoviePose, right: IAutoMoviePose): IAutoMovieVector3 {
  const delta: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    right.root!.rotation,
    AutoMovieEngineQuaternion.inverse(left.root!.rotation),
  );
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(delta),
    1 / STEP,
  );
}

function rate(
  left: IAutoMovieVector3,
  right: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(right, left),
    1 / STEP,
  );
}
