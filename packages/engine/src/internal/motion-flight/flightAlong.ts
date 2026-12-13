import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import { AutoMovieEngineQuaternion as Quaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 as Vector } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionFlight } from "../../motion/AutoMovieEngineMotionFlight";
import { AutoMovieEngineMotionVehicle } from "../../motion/AutoMovieEngineMotionVehicle";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { powBinary64 } from "../binary64/binary64Operations";
import { refuseKernel } from "../motion-validation/refuseKernel";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";

/**
 * Banks a flyer along a trajectory already planned.
 */
export function flightAlong(
  props: AutoMovieEngineMotionFlight.IAlong,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionFlight.IPlan>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionFlight.RefusalKind> {
  const { plan } = props;
  const lean = AutoMovieEngineMotionVehicle.prepareLean(undefined);
  if (props.bank !== undefined)
    for (const bend of plan.bends) {
      const angle = lean({ speed: bend.speed, curvature: 1 / bend.radius });
      if (angle > props.bank)
        return refuseKernel(
          "bank",
          "plan",
          angle,
          "Widen the turn or slow down.",
          {
            maximum: props.bank,
            unit: "deg",
          },
        );
    }
  const start = plan.knots[0]!;
  const roll = Quaternion.prepareAxisAngle({ x: 0, y: 0, z: -1 });
  const state = (t: number): AutoMovieEngineMotionFlight.IState => {
    const sample = plan.at(Math.max(start, Math.min(t, plan.end)));
    const moving = t >= start && t <= plan.end;
    const speed = moving ? sample.speed : 0;
    const acceleration = moving ? sample.acceleration : 0;
    const bank = lean(sample);
    const forward = Quaternion.rotateVector(sample.placement.rotation, {
      x: 0,
      y: 0,
      z: sample.reverse ? -1 : 1,
    });
    const lateral = { x: forward.z, y: 0, z: -forward.x };
    const yawRate = (speed * sample.curvature) / Math.hypot(1, sample.grade);
    const ratio =
      (sample.speed ** 2 * sample.curvature) /
      STANDARD_GRAVITY;
    const rollRate =
      (2 * speed * acceleration * sample.curvature +
        powBinary64(speed, 3) * sample.curvatureRate) /
      (STANDARD_GRAVITY * (1 + ratio ** 2));
    const signedBank = sample.reverse ? -bank : bank;
    return {
      distance: sample.distance,
      speed,
      bank: signedBank,
      climb: Math.atan(sample.grade) / Quaternion.DEG2RAD,
      load: Math.hypot(1, ratio),
      frame: {
        transform: {
          position: { ...sample.placement.translation },
          rotation: Quaternion.multiply(
            sample.placement.rotation,
            roll(signedBank),
          ),
        },
        velocity: Vector.scale(forward, speed),
        acceleration: Vector.add(
          Vector.scale(forward, acceleration),
          Vector.scale(lateral, speed * yawRate),
        ),
        angularVelocity: Vector.add(
          { x: 0, y: yawRate, z: 0 },
          Vector.scale(forward, -rollRate),
        ),
      },
    };
  };
  return {
    success: true,
    value: {
      start,
      end: plan.end,
      length: plan.length,
      instants: plan.instants,
      legs: plan.legSpans.map(({ from, span }) => ({
        start: plan.when(from),
        end: plan.when(from + span),
      })),
      state,
      at: (t) => state(t).frame,
    },
  };
}
