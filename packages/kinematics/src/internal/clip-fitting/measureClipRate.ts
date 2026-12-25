import type { IClipNeighbour } from "./IClipNeighbour";
import { weighClipNeighbours } from "./weighClipNeighbours";

/**
 * The rate of each number of a row, from the rows of its neighbours.
 *
 * Uses Fritsch-Carlson / Brodlie weighted harmonic-mean slopes at interior samples
 * and a PCHIP endpoint secant limiter at one-sided boundaries so Hermite cubics never
 * introduce preparatory-twitch overshoot past neighbouring samples.
 *
 * @reference [ajian-motion](https://github.com/Ajian-Motion/ajian-motion): shape-limited Hermite and endpoint secant slopes.
 */
export function measureClipRate(
  row: (index: number) => Float64Array,
  width: number,
  neighbours: readonly IClipNeighbour[],
): Float64Array {
  const rate: Float64Array = new Float64Array(width);
  if (neighbours.length === 0) return rate;
  if (neighbours.length === 1) {
    const { index, from, seconds } = neighbours[0]!;
    const there: Float64Array = row(index);
    const here: Float64Array = row(from);
    const inv: number = 1 / seconds;
    for (let c: number = 0; c < width; ++c)
      rate[c] = (there[c]! - here[c]!) * inv;
    return rate;
  }

  const [n0, n1] = neighbours as readonly [IClipNeighbour, IClipNeighbour];
  const there0: Float64Array = row(n0.index);
  const here0: Float64Array = row(n0.from);
  const there1: Float64Array = row(n1.index);
  const here1: Float64Array = row(n1.from);
  const h0: number = n0.seconds;
  const h1: number = n1.seconds;

  // Interior knot: one neighbour before (h0 < 0) and one behind (h1 > 0).
  if (h0 < 0 && h1 > 0) {
    const hL: number = -h0;
    const hR: number = h1;
    const w1: number = 2 * hR + hL;
    const w2: number = hR + 2 * hL;
    const wSum: number = w1 + w2;
    const invL: number = 1 / h0;
    const invR: number = 1 / h1;
    for (let c: number = 0; c < width; ++c) {
      const dL: number = (there0[c]! - here0[c]!) * invL;
      const dR: number = (there1[c]! - here1[c]!) * invR;
      if (dL * dR <= 0) {
        rate[c] = 0;
      } else {
        rate[c] = wSum / (w1 / dL + w2 / dR);
      }
    }
    return rate;
  }

  // One-sided boundary knot: parabolic slope clamped by endpoint secant limiter.
  const [w0, w1] = weighClipNeighbours(neighbours) as readonly [number, number];
  const inv0: number = 1 / h0;
  for (let c: number = 0; c < width; ++c) {
    const diff0: number = there0[c]! - here0[c]!;
    const diff1: number = there1[c]! - here1[c]!;
    const m: number = w0 * diff0 + w1 * diff1;
    const d0: number = diff0 * inv0;
    if (m * d0 <= 0) rate[c] = 0;
    else if (Math.abs(m) > 3 * Math.abs(d0)) rate[c] = 3 * d0;
    else rate[c] = m;
  }
  return rate;
}
