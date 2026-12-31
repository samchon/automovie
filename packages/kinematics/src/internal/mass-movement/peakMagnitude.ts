import {
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Greatest magnitude on [0, 1]. The derivative of the squared norm is twice the dot product with the rate. */
export function peakMagnitude(input: readonly IAutoMovieVector3[]): number {
  // Uniform changes of units leave all stationary times unchanged. Divide
  // each component directly so even a subnormal scale needs no reciprocal.
  let scale = 0;
  for (const { x, y, z } of input)
    scale = Math.max(scale, Math.abs(x), Math.abs(y), Math.abs(z));
  if (scale === 0 || scale === Infinity) return scale;
  const terms = input.map(({ x, y, z }) => ({
    x: x / scale,
    y: y / scale,
    z: z / scale,
  }));
  let degree = terms.length - 1;
  while (degree > 0) {
    const { x, y, z } = terms[degree]!;
    if (x !== 0 || y !== 0 || z !== 0) break;
    --degree;
  }
  if (!degree) return scale * AutoMovieGeometryVector3.length(terms[0]!);
  const slope = new Array<number>(2 * degree).fill(0);
  for (let i = 0; i <= degree; ++i)
    for (let j = 1; j <= degree; ++j)
      slope[i + j -
      1]! += j * AutoMovieGeometryVector3.dot(terms[i]!, terms[j]!);
  let peak = AutoMovieGeometryVector3.length(terms[0]!);
  for (const t of [1, ...AutoMovieGeometryExactPolynomialsOperations.rootsViewPolynomial(slope)]) {
    let value = terms[degree]!;
    for (let i = degree -
      1; i >= 0; --i)
      value = AutoMovieGeometryVector3.addScaled(terms[i]!, value, t);
    peak = Math.max(peak, AutoMovieGeometryVector3.length(value));
  }
  return scale * peak;
}
