import type { IAutoMovieMotionOscillator } from "@automovie/interface";

/**
 * The angular frequency, refusing a spring the closed form cannot read.
 */
export function omega(spring: IAutoMovieMotionOscillator.ISpring): number {
  if (spring.frequency <= 0)
    throw new Error(
      `AutoMovieEngineMotionOscillator: the frequency ${spring.frequency} Hz is not positive`,
    );
  if (spring.damping < 0)
    throw new Error(
      `AutoMovieEngineMotionOscillator: the damping ratio ${spring.damping} is negative`,
    );
  return 2 * Math.PI * spring.frequency;
}
