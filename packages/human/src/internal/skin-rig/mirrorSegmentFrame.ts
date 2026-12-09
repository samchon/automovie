import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

/**
 * Mirror a right-handed segment frame across the median sagittal plane `z = 0`.
 *
 * Applies `o' = (ox, oy, -oz)` and `R' = D R D` with `D = diag(1, 1, -1)`, so
 * `det(R') = +1` (right-handed SO(3)) while keeping `+X` forward, `+Y`
 * proximal/up and `+Z` pointing toward anatomical left on both sides.
 */
export function mirrorSegmentFrame(
  frame: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame {
  const [ox, oy, oz] = frame.origin;
  const [x, y, z] = frame.axes;
  return {
    origin: [ox, oy, -oz],
    axes: [
      [x[0], x[1], -x[2]],
      [y[0], y[1], -y[2]],
      [-z[0], -z[1], z[2]],
    ],
  };
}
