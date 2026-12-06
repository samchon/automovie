import {
  AutoMovieEngineMotionOrbit,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins the public ascent clock, its fuel and thrust, and its root motion.
 *
 * Scenarios:
 * 1. The upright burn matches the constant-flow solution from a raised pad.
 * 2. Burnout, coast, separation and reignition agree on time and preserve the
 *    craft's position and velocity. The outside reads hold at rest.
 * 3. The nose follows the pitched thrust and later the flight direction.
 * 4. Stage and pitch admission refuse invalid inputs and return to the pad.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the staged event clock, the two thrust regimes and the refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the engine package's public ascent entry and observes the timed root, thrust, mass and event readers.
 * @evidence contracts/development/testing.md#independent-expectations Uses the closed-form variable-mass vertical burn and ballistic coast as oracles, and compares the nose axes to the declared thrust and prograde directions.
 */
export function test_engine_motion_orbit_ascend(): void {
  const g: number = 9.80665;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const input: AutoMovieEngineMotionOrbit.IAscent = {
    pad: { x: 9, y: 5, z: -3 },
    start: 7,
    stages: [
      { dry: 4, propellant: 8, thrust: 40 * g, impulse: 4 },
      { dry: 5, propellant: 3, thrust: 20 * g, impulse: 10 },
    ],
    payload: 4,
    coast: 0.5,
    heading: 90,
    pitchTime: 0.6,
    pitch: 2,
  };
  const plan: AutoMovieEngineMotionOrbit.IAscentPlan = ascend(input);
  const upright: IAutoMovieMotionFrameSample = plan.at(7.4);
  const logMassRatio: number = Math.log(24 / 20);
  const height: number = 4 * g * (0.4 - 2 * logMassRatio) - (g * 0.4 ** 2) / 2;
  TestValidator.predicate(
    "constant-flow upright burn",
    vclose(upright.transform.position, { ...input.pad, y: input.pad.y + height }, 1e-10) &&
      vclose(upright.velocity, { x: 0, y: 4 * g * logMassRatio - g * 0.4, z: 0 }, 1e-10) &&
      vclose(upright.acceleration, { x: 0, y: g, z: 0 }, 1e-10) &&
      nclose(plan.mass(7.4), 20, 1e-12),
  );
  TestValidator.equals(
    "ordered ascent cue names",
    ["ignition", "pitch", "burnout1", "separation1", "burnout2", "separation2"],
    plan.instants.map(
      (event: IAutoMovieMotionTrajectory.IPlanInstant): string => event.label,
    ),
  );
  const burnout: number = plan.burnouts[0]!;
  const separation: number = plan.separations[0]!;
  TestValidator.predicate(
    "burn windows and attached masses",
    nclose(burnout, 7.8, 1e-12) &&
      nclose(separation, 8.3, 1e-12) &&
      nclose(plan.end, 9.8, 1e-12) &&
      nclose(plan.thrust(input.start), 40 * g, 1e-12) &&
      plan.thrust(burnout) === 0 &&
      nclose(plan.thrust(separation), 20 * g, 1e-12) &&
      plan.thrust(plan.end) === 0 &&
      plan.mass(input.start - 1) === 24 &&
      plan.mass(burnout) === 16 &&
      plan.mass(separation) === 12 &&
      plan.mass(plan.end) === 4,
  );
  const from: IAutoMovieMotionFrameSample = plan.at(burnout);
  const coast: IAutoMovieMotionFrameSample = plan.at(burnout + 0.25);
  TestValidator.predicate(
    "ballistic coast retains outgoing burn state",
    vclose(coast.transform.position, {
      x: from.transform.position.x + 0.25 * from.velocity.x,
      y: from.transform.position.y + 0.25 * from.velocity.y - g / 32,
      z: from.transform.position.z + 0.25 * from.velocity.z,
    }, 1e-10) &&
      vclose(coast.velocity, { ...from.velocity, y: from.velocity.y - 0.25 * g }, 1e-10) &&
      vclose(coast.acceleration, { ...zero, y: -g }, 1e-12) &&
      vclose(from.velocity, plan.at(burnout - 1e-6).velocity, 2e-5) &&
      vclose(plan.at(separation).velocity, plan.at(separation - 1e-6).velocity, 2e-5),
  );
  const before: IAutoMovieMotionFrameSample = plan.at(input.start - 1);
  const cutoff: IAutoMovieMotionFrameSample = plan.at(plan.end);
  const after: IAutoMovieMotionFrameSample = plan.at(plan.end + 1);
  TestValidator.predicate(
    "endpoint holds and moving cutoff",
    vclose(before.transform.position, input.pad, 1e-12) &&
      vclose(before.velocity, zero, 1e-12) &&
      cutoff.velocity.y > 0 &&
      vclose(after.transform.position, cutoff.transform.position, 1e-12) &&
      vclose(after.velocity, zero, 1e-12) &&
      vclose(after.acceleration, zero, 1e-12),
  );
  const turned: AutoMovieEngineMotionOrbit.IAscentPlan = ascend({
    ...input,
    stages: [{ dry: 15, propellant: 10, thrust: 80 * g, impulse: 100 }],
    payload: 5,
    pitchTime: 0.4,
    pitch: 0.5,
  });
  const ramp: IAutoMovieMotionFrameSample = turned.at(input.start + 0.65);
  const tilt: number = (0.25 * Math.PI) / 180;
  const nose: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    ramp.transform.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const drive: number = turned.thrust(input.start + 0.65) / turned.mass(input.start + 0.65);
  TestValidator.predicate(
    "one-degree-per-second tilt guides the root toward the authored heading",
    vclose(nose, { x: Math.sin(tilt), y: Math.cos(tilt), z: 0 }, 1e-10) &&
      vclose(ramp.angularVelocity, { x: 0, y: 0, z: -Math.PI / 180 }, 1e-10) &&
      vclose(ramp.acceleration, { x: drive * nose.x, y: drive * nose.y - g, z: 0 }, 1e-10),
  );
  const time: number = input.start + 6;
  const prograde: IAutoMovieMotionFrameSample = turned.at(time);
  const speed: number = Math.hypot(
    prograde.velocity.x,
    prograde.velocity.y,
    prograde.velocity.z,
  );
  const direction: IAutoMovieVector3 = {
    x: prograde.velocity.x / speed,
    y: prograde.velocity.y / speed,
    z: prograde.velocity.z / speed,
  };
  TestValidator.predicate(
    "flight direction overtakes and carries the pitch",
    direction.x > Math.sin((0.5 * Math.PI) / 180) &&
      vclose(AutoMovieEngineQuaternion.rotateVector(prograde.transform.rotation, { x: 0, y: 1, z: 0 }),
        direction, 1e-10) &&
      vclose(turned.at(time).transform.position, prograde.transform.position, 1e-12),
  );
  refuse({ ...input, payload: -1 }, "mass", "payload");
  refuse({ ...input, coast: -1 }, "time", "coast");
  refuse({ ...input, pitch: 90 }, "tilt", "pitch");
  refuse({ ...input, pitchTime: 3 }, "time", "pitchTime");
  refuse({ ...input, coast: 4 }, "ground", "pitch");
  refuse({ ...input, stages: [] }, "time", "stages");
  refuse(
    { ...input, stages: [{ ...input.stages[0]!, dry: 0 }] },
    "mass",
    "stages[0].dry",
  );
  refuse(
    { ...input, stages: [{ ...input.stages[0]!, impulse: 0 }] },
    "thrust",
    "stages[0].impulse",
  );
  refuse(
    { ...input, stages: [{ ...input.stages[0]!, thrust: g }] },
    "thrust",
    "stages[0].thrust",
  );
  refuse({ ...input, start: 1e20 }, "precision", "pitchTime");
}

function ascend(input: AutoMovieEngineMotionOrbit.IAscent): AutoMovieEngineMotionOrbit.IAscentPlan {
  const result: ReturnType<typeof AutoMovieEngineMotionOrbit.ascend> =
    AutoMovieEngineMotionOrbit.ascend(input);
  if (result.success === false)
    throw new Error(`Ascent refused on ${result.axis}: ${result.fix}`);
  return result.value;
}

function refuse(
  input: AutoMovieEngineMotionOrbit.IAscent,
  why: AutoMovieEngineMotionOrbit.RefusalKind,
  axis: string,
): void {
  const result: ReturnType<typeof AutoMovieEngineMotionOrbit.ascend> =
    AutoMovieEngineMotionOrbit.ascend(input);
  TestValidator.predicate(
    `refuse ${why} on ${axis}`,
    result.success === false && result.type === why && result.axis === axis,
  );
}
