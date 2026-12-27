import { AutoMovieGeometryExactPolynomialsOperations as Roots, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** Greatest magnitude on [0, 1]. The derivative of the squared norm is twice the dot product with the rate. */
export function peakMagnitude(terms: readonly Vector[]): number {
  let degree = terms.length - 1;
  while (degree > 0 && V.dot(terms[degree]!, terms[degree]!) === 0) --degree;
  if (!degree) return V.length(terms[0]!);
  const slope = new Array<number>(2 * degree).fill(0);
  for (let i = 0; i <= degree; ++i)
    for (let j = 1; j <= degree; ++j) slope[i + j - 1]! += j * V.dot(terms[i]!, terms[j]!);
  let peak = V.length(terms[0]!);
  for (const t of [1, ...Roots.rootsViewPolynomial(slope)]) {
    let value = terms[degree]!;
    for (let i = degree - 1; i >= 0; --i) value = V.addScaled(terms[i]!, value, t);
    peak = Math.max(peak, V.length(value));
  }
  return peak;
}
