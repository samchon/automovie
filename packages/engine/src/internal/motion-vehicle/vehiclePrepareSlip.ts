import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionVehicle,
} from "@automovie/interface";

import type { AutoMovieEngineMotionVehicle } from "../../motion/AutoMovieEngineMotionVehicle";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { DEG2RAD as DEGREE } from "../rotation/quaternion/DEG2RAD";
import { readAckermannSteer } from "./readAckermannSteer";
import { shortRadiusReason } from "./shortRadiusReason";

/**
 * Reads the steer and wheel speeds of a car drifting or skidding at a stated
 * angle to its path.
 */
export function vehiclePrepareSlip(
  vehicle: Pick<
    AutoMovieEngineMotionVehicle.ISlip,
    "wheelbase" | "track" | "rear" | "front" | "friction" | "peak"
  >,
): (
  path: Omit<
    AutoMovieEngineMotionVehicle.ISlip,
    "wheelbase" | "track" | "rear" | "front" | "friction" | "peak"
  >,
) =>
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionVehicle.ISlipResult>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionVehicle.SlipRefusal> {
  const grip: number = vehicle.friction * STANDARD_GRAVITY;
  const halfTrack: number = vehicle.track / 2;
  const { wheelbase, rear, front, peak } = vehicle;
  const rearToMass: number = wheelbase - front;
  return (
    path: Omit<
      AutoMovieEngineMotionVehicle.ISlip,
      "wheelbase" | "track" | "rear" | "front" | "friction" | "peak"
    >,
  ):
    | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionVehicle.ISlipResult>
    | IAutoMovieEngineRefusal<AutoMovieEngineMotionVehicle.SlipRefusal> => {
    const { curvature, reverse } = path;
    const turn: number = reverse === true ? -curvature : curvature;
    const bend: number = Math.abs(turn);
    const offset: number = rear * bend;
    if (offset > 1)
      return {
        success: false,
        type: "radius",
        axis: "curvature",
        value: curvature,
        feasible: {
          type: "range",
          minimum: -1 / rear,
          maximum: 1 / rear,
          unit: "1/m",
        },
        fix: shortRadiusReason(rear, bend),
      };
    const longitudinal: number = Math.abs(path.acceleration);
    const lateral: number = path.speed * path.speed * bend;
    if (Math.hypot(longitudinal, lateral) > grip)
      return {
        success: false,
        type: "friction",
        axis: "speed",
        value: path.speed,
        feasible:
          longitudinal > grip
            ? null
            : {
                type: "range",
                minimum: 0,
                maximum: Math.sqrt(
                  Math.sqrt((grip - longitudinal) * (grip + longitudinal)) /
                    bend,
                ),
                unit: "m/s",
              },
        fix:
          longitudinal > grip
            ? "reduce the longitudinal acceleration"
            : "lower the speed on the bend",
      };
    const forward: number = Math.sqrt((1 - offset) * (1 + offset));
    const side: number = rearToMass * turn;
    const angleDegrees: number = path.angle;
    if (angleDegrees !== 0) {
      const massHeading: number = Math.atan2(side, forward) / DEGREE;
      if (Math.abs(angleDegrees - massHeading) >= 90)
        return {
          success: false,
          type: "angle",
          axis: "angle",
          value: angleDegrees,
          feasible: {
            type: "range",
            minimum: massHeading - 90,
            maximum: massHeading + 90,
            unit: "deg",
          },
          fix: "keep the longitudinal component of the axle velocity positive",
        };
    }
    // Rotate the mass centre's velocity into the yawed chassis frame.
    // Rigid-body point velocities then give each axle's contact direction.
    const angle: number = angleDegrees * DEGREE;
    const cos: number = Math.cos(angle);
    const sin: number = Math.sin(angle);
    const z: number = forward * cos + side * sin;
    const x: number = side * cos - forward * sin;
    const rearSide: number = x - side;
    const rearSlip: number = Math.atan2(rearSide, z) / DEGREE;
    let steer: IAutoMovieMotionVehicle.ISteer;
    if (angleDegrees === 0)
      steer = readAckermannSteer(wheelbase, halfTrack, turn, bend, forward);
    else {
      const frontSide: number = x + front * turn;
      const half: number = halfTrack * turn;
      steer = {
        mean: Math.atan2(frontSide, z) / DEGREE,
        left: Math.atan2(frontSide, z - half) / DEGREE,
        right: Math.atan2(frontSide, z + half) / DEGREE,
        radius: turn === 0 ? Infinity : Math.hypot(z, rearSide) / bend,
      };
    }
    return {
      success: true,
      value: {
        steer,
        front: 0,
        rear: rearSlip,
        wheel: path.handbrake ? 0 : (reverse ? -1 : 1) * path.speed * z,
        held: Math.abs(rearSlip) <= peak && !(path.handbrake && lateral > 0),
      },
    };
  };
}
