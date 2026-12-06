import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A strike starts a loose prop at its displayed frame on the action clock.
 *
 * Scenarios:
 * 1. A stated velocity starts exactly one flight and adds no grip or support.
 * 2. A timed aim reaches the target from the rotated sphere centre. An angle
 *    aim starts at 45 degrees and reaches a point at the centre's height.
 * 3. A fixed or held prop, a zero flight time and an unreachable angle refuse.
 * 4. The displayed toe reflects the normal component of an incoming flight
 *    and retains its tangential velocity.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the launch instant, aim variants and refusal scenarios.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public custody command with an in-memory prop and fixed phases.
 * @evidence contracts/development/testing.md#independent-expectations Uses the authored prop frame and the closed projectile parabola under 9.80665 m/s² gravity.
 */
export async function test_motions_authoring_custody_strike(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const frame: IAutoMovieRigidTransform = {
    position: { x: 1, y: 0.4, z: 0.6 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      90,
    ),
  };
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame,
    points: {},
    shapes: [
      {
        id: "ball",
        kind: "sphere",
        material: "rubber",
        radius: 0.1,
        transform: {
          position: { x: 0, y: 0, z: 0.2 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    ],
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      offset: 2,
      props: [ball],
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "windup", length: 0.5, fixed: true },
      { name: "impact", length: 0.3, fixed: true, event: false },
    ],
  });
  const prepare = (
    aim: IAutoMovieMotionHumanCustody.IStrikeAim,
    action: IAutoMovieMotionHumanActionContext = context,
  ): IAutoMovieMotionHumanPreparedPart => AutoMovieMotionHumanCustody.strike(
    action,
    {
      phases,
      prop: "ball",
      effector: { type: "foot", side: "right", point: "toe" },
      time: "impact",
      aim,
    },
  );

  const velocity: IAutoMovieVector3 = { x: 0.5, y: 0.25, z: 3 };
  const direct: IAutoMovieMotionHumanPreparedPart = prepare({
    type: "velocity",
    velocity,
  });
  const launch: IAutoMovieMotionPropLaunch = direct.launches[0]!;
  TestValidator.predicate(
    "one impact at the named second without a grip or support",
    direct.launches.length === 1 &&
      direct.events.length === 1 &&
      direct.events[0]!.name === "impact" &&
      nclose(direct.events[0]!.time, 0.5, 1e-12) &&
      direct.holds.length === 0 &&
      direct.contacts.length === 0 &&
      direct.tracks.length === 0,
  );
  TestValidator.predicate(
    "the published frame and velocity keep the authored origin",
    launch.prop === "ball" &&
      nclose(launch.time, 0.5, 1e-12) &&
      vclose(launch.point, frame.position) &&
      qclose(launch.rotation!, frame.rotation) &&
      vclose(launch.velocity, velocity),
  );

  // A 90-degree turn about +Y puts the 0.2 m sphere offset on world +X.
  const centre: IAutoMovieVector3 = { x: 1.2, y: 0.4, z: 0.6 };
  const endpoint: IAutoMovieVector3 = { x: 1.2, y: 0.4, z: 4.6 };
  const target: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: {
      position: endpoint,
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const duration: number = 0.8;
  const aimed: IAutoMovieMotionPropLaunch = prepare({
    type: "target",
    target,
    duration,
  }).launches[0]!;
  TestValidator.predicate(
    "fixed-time ball aim uses its centre",
    nclose(aimed.sphere!.radius, 0.1) &&
      vclose(aimed.point, frame.position) &&
      vclose(arrival(centre, aimed.velocity, duration), endpoint),
  );
  const angled: IAutoMovieMotionPropLaunch = prepare({
    type: "angle",
    target,
    elevation: 45,
  }).launches[0]!;
  TestValidator.predicate(
    "angle and arrival of a 45-degree ball aim",
    nclose(angled.velocity.y, angled.velocity.z) && angled.velocity.z > 0 &&
      vclose(arrival(centre, angled.velocity, 4 / angled.velocity.z), endpoint),
  );

  const fixed = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    prepare(
      { type: "velocity", velocity },
      motionActionContext(body, {}, { props: [{ ...ball, fixed: true }] }),
    ),
  );
  const held = captureRefusal(AutoMovieMotionHumanRefusal, () => prepare(
    { type: "velocity", velocity },
    motionActionContext(body, {}, { props: [ball], holds: { right: "ball" } }),
  ));
  const instantaneous = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    prepare({ type: "target", target, duration: 0 }),
  );
  const tooFlat = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    prepare({ type: "angle", target, elevation: 0 }),
  );
  TestValidator.predicate(
    "fixed prop is refused",
    fixed?.kind === "affordance" && fixed.axis === "prop",
  );
  TestValidator.predicate(
    "held prop is refused",
    held?.kind === "affordance" && held.axis === "prop",
  );
  TestValidator.predicate(
    "zero flight is refused",
    instantaneous?.kind === "parameter" && instantaneous.axis === "aim.seconds",
  );
  TestValidator.predicate(
    "flat launch is refused",
    tooFlat?.kind === "reach" && tooFlat.axis === "aim.elevation",
  );

  const toe: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", site: "toeRight" },
  })(0.5);
  const vector: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    (local: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(toe.rotation, local);
  const incoming: IAutoMovieVector3 = vector({ x: 1.3, y: -2, z: 0.7 });
  const impact: number = 2.5;
  const sample: (t: number) => IAutoMovieRigidTransform =
    (t: number): IAutoMovieRigidTransform => ({
      ...frame,
      position: AutoMovieEngineVector3.addScaled(
        frame.position,
        incoming,
        t - impact,
      ),
    });
  const tracked: IAutoMovieMotionHumanActionContext = {
    ...context,
    prop: (): IAutoMovieMotionHumanPropReader => ({
      ...context.prop(ball.subject),
      flightApproach: (t, before): IAutoMovieMotionHumanPropReader.IFlightApproach => ({
        launch,
        frame: sample(t),
        before: sample(before),
        sample,
      }),
    }),
  };
  const deflected: IAutoMovieMotionPropLaunch =
    prepare({ type: "deflect", restitution: 0.6 }, tracked).launches[0]!;
  TestValidator.predicate(
    "reflection keeps tangent speed and returns sixty percent of normal speed",
    vclose(deflected.point, frame.position, 1e-10) &&
      vclose(deflected.velocity, vector({ x: 1.3, y: 1.2, z: 0.7 }), 1e-8),
  );
  const absent = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    prepare({ type: "deflect", restitution: 0.6 }),
  );
  TestValidator.predicate(
    "a deflection needs an incoming flight",
    absent?.kind === "reach" && absent.axis === "time",
  );
}

/** Position reached after uniform vertical acceleration over `t` seconds. */
function arrival(
  from: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  t: number,
): IAutoMovieVector3 {
  return {
    x: from.x + velocity.x * t,
    y: from.y + velocity.y * t - 0.5 * 9.80665 * t * t,
    z: from.z + velocity.z * t,
  };
}
