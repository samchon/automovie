import { AutoMovieCoreQuaternion as Quaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 as Vector } from "../../math/algebra/AutoMovieCoreVector3";
import { AutoMovieCoreMotionVehicle } from "../../motion/evaluation/AutoMovieCoreMotionVehicle";
import type { IAutoMovieCoreKernelError } from "../../motion/evaluation/IAutoMovieCoreKernelError";
import type { AutoMovieCoreMotionFlight } from "../../motion/trajectory/AutoMovieCoreMotionFlight";
import { powBinary64 } from "../binary64/binary64Operations";
import { refuseKernel } from "../motion-validation/refuseKernel";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { describeKernelRefusal } from "../validation-shared/describeKernelRefusal";

/**
 * Banks a flyer along a trajectory already planned.
 */
export function flightAlong(
  props: AutoMovieCoreMotionFlight.IAlong,
): AutoMovieCoreMotionFlight.IResult {
  const { plan } = props;
  const lean = AutoMovieCoreMotionVehicle.prepareLean(undefined);
  const errors: IAutoMovieCoreKernelError<AutoMovieCoreMotionFlight.RefusalKind>[] = [];
  if (props.bank !== undefined)
    for (const bend of plan.bends) {
      const angle = lean({ speed: bend.speed, curvature: 1 / bend.radius });
      if (angle > props.bank)
        errors.push({
          ...describeKernelRefusal(refuseKernel(
            "bank", "plan", angle, "Widen the turn or slow down.",
            { maximum: props.bank, unit: "deg" },
          )),
          location: { filmTime: bend.time, point: plan.at(bend.time).placement.translation },
        });
    }
  const start = plan.knots[0]!;
  const roll = Quaternion.prepareAxisAngle({ x: 0, y: 0, z: -1 });
  const state = (t: number): AutoMovieCoreMotionFlight.IState => {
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
  const value: AutoMovieCoreMotionFlight.IPlan = {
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
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
