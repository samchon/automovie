import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/**
 * Prepare the hips' travel along the push at a second: the critically damped
 * pendulum's `speed t e^(-w0 t)`.
 * Parameter local: The push's horizontal direction in the body's frame.
 * Parameter speed: The centre's speed along the push, m/s.
 * Parameter w0: The pendulum's frequency, radians per second.
 * Returns: The reader of the hips' shift, metres.
 */
export function prepareShift(
  local: IAutoMovieVector3,
  speed: number,
  w0: number,
): (t: number) => IAutoMovieVector3 {
  return (t: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(local, speed * t * Math.exp(-w0 * t));
}
