import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * A sprung car body pitches under braking and acceleration and rolls out of a
 * turn about its trajectory placement, by the engine's damped oscillator under the
 * chassis's acceleration (G14).
 *
 * Scenarios:
 *
 * 1. Braking at `b` long enough for the critically damped pitch to settle, the
 *    body pitches nose down to its gradient times `b / g` within 1 %.
 * 2. Speeding up, the body pitches nose up (squats).
 * 3. Cruising a straight, the body neither pitches nor rolls.
 * 4. Cruising a left arc at `v`, the body rolls to the right by its roll gradient
 *    times `v² / (g R)` within 1 %, once settled.
 * 5. A sprung plan never settles exactly, so it ends at infinity, and its root has
 *    no closed-form rate.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the sprung body's pitch under braking and squat, its roll in a turn, the still cruise and the unsettled end.
 * @evidence contracts/development/testing.md#behavioral-verification Drives real trajectories through `AutoMovieMotionVehicle.drive` and reads only the planned root, its rate and the plan's end.
 * @evidence contracts/development/testing.md#independent-expectations The settled pitch `gradient · b / g` and roll `gradient · v² / (g R)` come from the suspension's gradients; a body pitching the wrong way or rolling into the turn fails them.
 */
export function test_motions_entity_vehicle_suspension(): void {
  const suspension: IAutoMovieVehicle.ISuspension = {
    pitch: { frequency: 1.5, damping: 1, gradient: 2 },
    roll: { frequency: 1.5, damping: 1, gradient: 4 },
    heave: { frequency: 1.5, damping: 1 },
  };
  const { entity, vehicle } = vehicleEntities.car(suspension);
  const g: number = AutoMovieEngineGravity.STANDARD;

  // 1 to 3. A straight: speed up at 2, cruise at 10, brake at 4.
  const straight: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 120 }],
    cruise: 10,
    acceleration: 2,
    deceleration: 4,
  });
  const ride: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory: straight,
  });
  const stop: number = straight.end;
  const braking: number = stop - 0.05;
  TestValidator.predicate(
    "braking pitches nose down to the gradient",
    nclose(pitch(ride, straight, braking), (2 * 4) / g, (0.01 * 8) / g),
  );
  TestValidator.predicate(
    "speeding up squats",
    pitch(ride, straight, straight.knots[0]! + 2) < 0,
  );
  const cruising: number = straight.when(60);
  TestValidator.predicate(
    "cruising is level",
    nclose(pitch(ride, straight, cruising), 0, 1e-6) &&
      nclose(roll(ride, straight, cruising), 0, 1e-9),
  );

  // 4. A left arc at 6 m/s.
  const R: number = 30;
  const arc: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "turn", radius: R, angle: 180 }],
    cruise: 6,
    acceleration: 3,
    deceleration: 3,
  });
  const turning: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory: arc,
  });
  const settled: number = arc.when(arc.length / 2);
  const steady: number = (4 * 36) / (g * R);
  TestValidator.predicate(
    "a left turn rolls the body to the right",
    nclose(roll(turning, arc, settled), steady, 0.01 * steady),
  );

  // 5. The plan's window and rate.
  TestValidator.equals("a sprung plan never settles", ride.end, Infinity);
  TestValidator.equals(
    "a sprung root has no closed rate",
    ride.rate(cruising),
    null,
  );
}

/* Plan a ride, failing the case on a refusal. */
function drive(
  props: IAutoMovieMotionVehicleDrive.IProps<vehicleEntities.CarLink>,
): IAutoMovieMotionEntityPlan<vehicleEntities.CarLink> {
  const result: IAutoMovieMotionVehicleDrive.IResult<vehicleEntities.CarLink> =
    AutoMovieMotionVehicle.drive(props);
  if (!result.success)
    throw new Error(`the ride is refused: ${result.axis}: ${result.reason}`);
  return result.plan;
}

/* The body's turn from its trajectory placement at a second. */
function offset(
  ride: IAutoMovieMotionEntityPlan,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  seconds: number,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(trajectory.at(seconds).placement.rotation),
    ride.pose(seconds).root.rotation,
  );
}

/* The body's pitch at a second, degrees, positive nose down. */
function pitch(
  ride: IAutoMovieMotionEntityPlan,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  seconds: number,
): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    offset(ride, trajectory, seconds),
    { x: 0, y: 0, z: 1 },
  );
  return (Math.atan2(-forward.y, forward.z) * 180) / Math.PI;
}

/* The body's roll at a second, degrees, positive to the right. */
function roll(
  ride: IAutoMovieMotionEntityPlan,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  seconds: number,
): number {
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    offset(ride, trajectory, seconds),
    { x: 0, y: 1, z: 0 },
  );
  return (Math.atan2(-up.x, up.y) * 180) / Math.PI;
}
