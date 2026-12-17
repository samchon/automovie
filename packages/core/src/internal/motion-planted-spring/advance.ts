import type { AutoMovieCoreMotionPlantedSpring } from "../../motion/retarget/AutoMovieCoreMotionPlantedSpring";

/** Read a single step's uniformly accelerated path. */
export function advance(
  from: AutoMovieCoreMotionPlantedSpring.ISample,
  time: number,
): AutoMovieCoreMotionPlantedSpring.ISample {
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
