import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";
import { quadraticRoots } from "../polynomial-roots/quadraticRoots";
import type { IBallisticProjectileKinematics } from "../projectile-flight/IBallisticProjectileKinematics";
import { prepareBallisticProjectileKinematics } from "../projectile-flight/prepareBallisticProjectileKinematics";

/**
 * Prepare the exact second a free flight's centre crosses a gate's plane in
 * its direction, inside the ring by at least the ball's radius: the crossing
 * of a parabola through a plane is a quadratic in time, so no frame is
 * sampled. A basketball scores going down through the hoop's plane within its
 * inner radius less the ball's (FIBA Equipment 3.4.1: a 450-459 mm ring, a
 * 238.7-245 mm ball).
 */
export function ballisticPrepareGate(
  gravity: IAutoMovieVector3,
  ball: number,
  ring: AutoMovieCoreMotionBallistic.IGate,
  span: number,
): (origin: IAutoMovieVector3, velocity: IAutoMovieVector3) => number | null {
  const n: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(ring.normal);
  // The height above the plane against its normal: the ball crosses where
  // it falls through zero, moving along +n.
  const a: number = -0.5 * AutoMovieCoreVector3.dot(gravity, n);
  const room: number = ring.radius - ball;
  return (
    origin: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
  ): number | null => {
    const b: number = -AutoMovieCoreVector3.dot(velocity, n);
    const c: number = -AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.subtract(origin, ring.centre),
      n,
    );
    const motion: IBallisticProjectileKinematics =
      prepareBallisticProjectileKinematics({
        origin,
        velocity,
        gravity,
      });
    for (const t of quadraticRoots(a, b, c).sort(
      (x: number, y: number): number => x - y,
    )) {
      if (t < 0 || t > span) continue;
      if (AutoMovieCoreVector3.dot(motion.velocity(t), n) <= 0) continue;
      const off: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        motion.position(t),
        ring.centre,
      );
      const height: number = AutoMovieCoreVector3.dot(off, n);
      const radial: number = Math.hypot(
        off.x - n.x * height,
        off.y - n.y * height,
        off.z - n.z * height,
      );
      if (radial <= room) return t;
    }
    return null;
  };
}
