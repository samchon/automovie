import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/**
 * Differentiate vector coefficients and apply the caller chart-scale factor.
 * A constant produces an empty coefficient array.
 */
export function differentiateBernsteinVector(
  c: readonly AutoMovieVector3Tuple[],
  factor: number = 1,
): AutoMovieBernsteinPolynomial64 {
  const degree: number = c.length - 1;
  if (degree <= 0) return [];
  const scale: number = degree * factor;
  const out: AutoMovieBernsteinPolynomial64 = new Array(degree);
  let previous: AutoMovieVector3Tuple = c[0]!;
  for (let i: number = 0; i < degree; ++i) {
    const current: AutoMovieVector3Tuple = c[i + 1]!;
    out[i] = [
      (current[0] - previous[0]) * scale,
      (current[1] - previous[1]) * scale,
      (current[2] - previous[2]) * scale,
    ];
    previous = current;
  }
  return out;
}
