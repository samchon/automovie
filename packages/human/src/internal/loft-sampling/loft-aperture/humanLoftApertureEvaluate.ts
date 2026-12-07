import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

/**
 * World point of the margin at phase t.
 *
 * @param aperture Aperture data.
 * @param t Phase in radians.
 */
export function humanLoftApertureEvaluate(
  aperture: IAutoMovieHumanLoftAperture,
  t: number,
): AutoMovieVector3Tuple {
  const w: number = 2 * aperture.order + 1;
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  for (let axis: number = 0; axis < 3; axis++) {
    const c: number[] = aperture.coefficients;
    let v: number = c[axis * w]!;
    for (let k: number = 1; k <= aperture.order; k++)
      v +=
        c[axis * w + 2 * k - 1]! * Math.cos(k * t) +
        c[axis * w + 2 * k]! * Math.sin(k * t);
    out[axis] = v;
  }
  return out;
}
