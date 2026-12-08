import type { AutoMovieEngineMotionPlantedSpring } from "../../motion/AutoMovieEngineMotionPlantedSpring";

/** Read a single step's uniformly accelerated path. */
export function advance(from: AutoMovieEngineMotionPlantedSpring.ISample, time: number): AutoMovieEngineMotionPlantedSpring.ISample {
  const t: number = time - from.time;
  const halfSquare: number = 0.5 * t * t;
  const { position, velocity, acceleration } = from;
  return {
    time,
    position: {
      forward: position.forward + velocity.forward * t + acceleration.forward * halfSquare,
      up: position.up + velocity.up * t + acceleration.up * halfSquare,
    },
    velocity: {
      forward: velocity.forward + acceleration.forward * t,
      up: velocity.up + acceleration.up * t,
    },
    acceleration,
  };
}
