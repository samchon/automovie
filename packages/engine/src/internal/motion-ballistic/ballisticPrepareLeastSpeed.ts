import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

/**
 * Prepare the least-speed launch that carries a point onto a target under
 * gravity: at horizontal distance `d` and rise `h` against gravity of magnitude `g`,
 * the least speed is `v^2 = g (h + sqrt(d^2 + h^2))`, launched at `tan
 * theta = v^2 / (g d)` above the horizontal, the angle halfway between the
 * vertical and the line to the target (the classical minimum-speed
 * trajectory, e.g. Halliday, Resnick and Walker, Fundamentals of Physics,
 * ch. 4). A target straight above or below is reached by a vertical launch.
 */
export function ballisticPrepareLeastSpeed(
  gravity: IAutoMovieVector3,
): (from: IAutoMovieVector3, to: IAutoMovieVector3) => AutoMovieEngineMotionBallistic.ILaunch | null {
  const g: number = AutoMovieEngineVector3.length(gravity);
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.scale(gravity, -1 / g);
  return (from: IAutoMovieVector3, to: IAutoMovieVector3): AutoMovieEngineMotionBallistic.ILaunch | null => {
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      to,
      from,
    );
    const h: number = AutoMovieEngineVector3.dot(delta, up);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      delta,
      up,
      -h,
    );
    const d: number = AutoMovieEngineVector3.length(across);
    if (d === 0 && h === 0) return null;
    if (d === 0) {
      // Straight up: the least speed just reaches it; straight down: a drop.
      if (h <= 0)
        return {
          velocity: { x: 0, y: 0, z: 0 },
          time: Math.sqrt((-2 * h) / g),
        };
      const speed: number = Math.sqrt(2 * g * h);
      return {
        velocity: AutoMovieEngineVector3.scale(up, speed),
        time: speed / g,
      };
    }
    const squared: number = g * (h + Math.hypot(d, h));
    const speed: number = Math.sqrt(squared);
    const theta: number = Math.atan2(squared, g * d);
    const forward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      across,
      1 / d,
    );
    const horizontal: number = speed * Math.cos(theta);
    return {
      velocity: AutoMovieEngineVector3.addScaled(
        AutoMovieEngineVector3.scale(forward, horizontal),
        up,
        speed * Math.sin(theta),
      ),
      time: d / horizontal,
    };
  };
}
