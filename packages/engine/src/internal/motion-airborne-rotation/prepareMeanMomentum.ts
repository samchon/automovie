import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A knot's relative momentum from the interval readings (`mids[c]` runs from
 * knot `c` to knot `c + 1`), second order, for fewer than four intervals: the
 * mean of the two either side inside, the linear extrapolation of the two
 * nearest at an end, or the one reading.
 */
export function prepareMeanMomentum(
  mids: readonly IAutoMovieVector3[],
  intervals: number,
): (k: number) => IAutoMovieVector3 {
  return (k: number): IAutoMovieVector3 => {
    const inside: boolean = k > 0 && k < intervals;
    const near: IAutoMovieVector3 = mids[k === 0 ? 0 : k - 1]!;
    const far: IAutoMovieVector3 = inside
      ? mids[k]!
      : intervals === 1
        ? near
        : mids[k === 0 ? 1 : k - 2]!;
    const weight: number = inside ? 0.5 : -0.5;
    return {
      x: near.x + weight * (far.x - near.x),
      y: near.y + weight * (far.y - near.y),
      z: near.z + weight * (far.z - near.z),
    };
  };
}
