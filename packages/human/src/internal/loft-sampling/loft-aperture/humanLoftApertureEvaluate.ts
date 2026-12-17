import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

/**
 * World point of the margin at phase t.
 *
 * @param aperture Aperture data.
 * @param t Phase in radians.
 * @param derivative Optional output for the world tangent in mm per radian.
 */
export function humanLoftApertureEvaluate(
  aperture: IAutoMovieHumanLoftAperture,
  t: number,
  derivative?: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const w: number = 2 * aperture.order + 1;
  const c: number[] = aperture.coefficients;
  const out: AutoMovieVector3Tuple = [c[0]!, c[w]!, c[2 * w]!];
  if (derivative !== undefined) derivative.fill(0);
  for (let k: number = 1; k <= aperture.order; k++) {
    const cos: number = Math.cos(k * t);
    const sin: number = Math.sin(k * t);
    for (let axis: number = 0; axis < 3; axis++) {
      const a: number = c[axis * w + 2 * k - 1]!;
      const b: number = c[axis * w + 2 * k]!;
      out[axis] = out[axis]! + (a * cos + b * sin);
      if (derivative !== undefined)
        derivative[axis] = derivative[axis]! + k * (b * cos - a * sin);
    }
  }
  return out;
}
