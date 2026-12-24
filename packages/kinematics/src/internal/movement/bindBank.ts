import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieMotionTrajectory as Path } from "@automovie/interface";

const roll = Q.prepareAxisAngle({ x: 0, y: 0, z: -1 });

export function bindBank(plan: Path.IPlan) {
  const start = plan.knots[0]!;
  return {
    root(time: number) {
      const sample = plan.at(Math.max(start, Math.min(time, plan.end)));
      return frame(sample, sample.speed ** 2 * sample.curvature / Gravity.STANDARD);
    },
    rate(time: number) {
      const sample = plan.at(Math.max(start, Math.min(time, plan.end)));
      const { curvature, grade, curvatureRate, reverse, placement } = sample;
      const ratio = sample.speed ** 2 * curvature / Gravity.STANDARD;
      const moving = time >= start && time <= plan.end;
      const speed = moving ? sample.speed : 0;
      const acceleration = moving ? sample.acceleration : 0;
      const forward = Q.rotateVector(placement.rotation, { x: 0, y: 0, z: reverse ? -1 : 1 });
      const yaw = speed * curvature / Math.hypot(1, grade);
      const tilt = speed * (2 * acceleration * curvature + speed ** 2 * curvatureRate) /
        (Gravity.STANDARD * (1 + ratio ** 2));
      return { transform: frame(sample, ratio), velocity: V.scale(forward, speed),
        acceleration: V.addScaled(V.scale(forward, acceleration), { x: forward.z, y: 0, z: -forward.x }, speed * yaw),
        angularVelocity: V.addScaled({ x: 0, y: yaw, z: 0 }, forward, -tilt) };
    },
  };
}

/** Balance lateral acceleration with the lift component normal to gravity. */
function frame({ placement, reverse }: Path.IState, ratio: number) {
  return {
    position: { ...placement.translation },
    rotation: ratio === 0
      ? Q.copy(placement.rotation)
      : Q.multiply(
          placement.rotation,
          roll((reverse ? -1 : 1) * Math.atan(ratio) / Q.DEG2RAD),
        ),
  };
}
