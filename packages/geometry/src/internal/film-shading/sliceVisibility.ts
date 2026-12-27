import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";

/**
 * Closed-form cosine-weighted hemisphere slice visibility integral over
 * clamped horizon angles `[low, high]` around projected slice normal `normal`.
 *
 * @reference Jiménez, Wu, Pesce & Jarabo (2016), "Practical Real-Time
 *   Strategies for Accurate Indirect Occlusion", SIGGRAPH 2016 Physically Based
 *   Shading Course, eq. (7).
 */
export function sliceVisibility(
  normal: number,
  length: number,
  low: number,
  high: number,
): number {
  const n: number = normal;
  const h0: number = n + Math.max(low - n, -Math.PI / 2);
  const h1: number = n + Math.min(high - n, Math.PI / 2);
  function arc(h: number): number {
    return (cosBinary64(n) + 2 * h * sinBinary64(n) -
      cosBinary64(2 * h - n)) /
      4;
  }
  return length * (arc(h0) + arc(h1));
}
