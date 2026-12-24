import type { ITrackEnd } from "./ITrackEnd";

/** Turning speed of the second frame in the axes of the first, radians per second: half the sum of `d x d'`. */
export function turningOf(
  { axes, axesRate }: Pick<ITrackEnd, "axes" | "axesRate">,
): Float64Array {
  const turn: Float64Array = new Float64Array(3);
  for (let axis: number = 0; axis < 3; ++axis)
    for (let c: number = 0; c < 3; ++c) {
      const [y, z] = [(c + 1) % 3, (c + 2) % 3];
      turn[c] =
        turn[c]! + (axes[3 * axis +
        y]! * axesRate[3 * axis +
        z]! -
        axes[3 * axis +
        z]! * axesRate[3 * axis +
        y]!) / 2;
    }
  return turn;
}
