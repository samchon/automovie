import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";

/**
 * Closed-form cosine-weighted hemisphere slice visibility integral over
 * clamped horizon angles `[low, high]` around projected slice normal `normal`.
 *
 * @reference Jiménez, Wu, Pesce & Jarabo (2016), "Practical Real-Time
 *   Strategies for Accurate Indirect Occlusion", SIGGRAPH 2016 Physically Based
 *   Shading Course, eq. (10).
 */
export function sliceVisibility(
  normal: number,
  length: number,
  low: number,
  high: number,
): number {
  if (length === 0 || (low === 0 && high === 0)) return 0;
  const lower: number = normal - Math.PI / 2;
  const upper: number = normal + Math.PI / 2;
  if (normal === 0) {
    // 1 - cos(2h) = 2 sin²(h), without cancellation near a closed horizon.
    const left: number = low <= lower ? 1 : low === 0 ? 0 : sinBinary64(low);
    const right: number = high >= upper ? 1 : high === 0 ? 0 : sinBinary64(high);
    return length * ((left * left + right * right) / 2);
  }
  const cosine: number = cosBinary64(normal);
  const sine: number = sinBinary64(normal);
  // At either tangent cos(2h - n) = -cos(n).
  if (low <= lower && high >= upper)
    return length * (cosine + normal * sine);
  function arc(h: number, tangent: number): number {
    if (h === 0) return 0;
    if (h === tangent) return (cosine + h * sine) / 2;
    return (cosine + 2 * h * sine - cosBinary64(2 * h - normal)) / 4;
  }
  return length * (arc(Math.max(low, lower), lower) + arc(Math.min(high, upper), upper));
}
