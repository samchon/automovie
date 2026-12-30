import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { GAUSS_LEGENDRE_8 } from "../numeric-integration/GAUSS_LEGENDRE_8";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";

const NORMAL: number = powerOfTwo(-1022);
const UP: number = powerOfTwo(64);
const SMALL: number = powerOfTwo(-960);
const LARGE: number = powerOfTwo(950);

/**
 * Integrate the density with eight Gauss–Legendre nodes. A wave can have a
 * representable amplitude even when its variance lies outside binary64.
 */
export function integrateSpectralVariance(
  density: (wavenumber: number) => number,
  low: number,
  high: number,
  output: "variance" | "amplitude" = "variance",
): number {
  const width: number = high - low;
  const half: number = width / 2;
  const center: number = midpoint(low, high);
  // The outer node lies over 1% of the width from either edge. A rounded
  // center or subnormal half-width can exhaust that margin on narrow bands.
  const narrow: boolean = half < NORMAL || width < 128 * Number.EPSILON * high;
  const { nodes, weights } = GAUSS_LEGENDRE_8;
  let sum: number = 0;
  let scale: number = 1;
  for (let k: number = 0; k < nodes.length; ++k) {
    const node: number = center + half * nodes[k]!;
    const value: number = density(narrow ? Math.max(low, Math.min(high, node)) : node);
    // Positive weights sum to two. Keep headroom for the sum and scale
    // subnormal densities before weighting, without rereading a node.
    if (value > LARGE && scale !== 0.25) {
      sum *= 0.25 / scale;
      scale = 0.25;
    } else if (value > 0 && value < SMALL && sum < SMALL && scale === 1) {
      sum *= UP;
      scale = UP;
    }
    sum += weights[k]! * (value * scale);
  }
  if (sum === 0 || width === 0) return 0;
  if (scale === 1 && half >= NORMAL) {
    const variance: number = sum * half;
    if (output === "variance") return variance;
    if (variance >= NORMAL && variance <= Number.MAX_VALUE / 2)
      return Math.sqrt(2 * variance);
  }
  // Twice the integral is width * sum / scale. Split the root before
  // multiplying so neither a vanished half-width nor a lost square matters.
  const amplitude: number = (Math.sqrt(sum) / Math.sqrt(scale)) * Math.sqrt(width);
  return output === "amplitude" ? amplitude : amplitude * (amplitude / 2);
}
