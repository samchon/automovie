import type { PlanarPoint } from "./PlanarPoint";
import { planarSide } from "./planarSide";
import { pointOnSegment } from "./pointOnSegment";

/**
 * How two closed segments meet: `cross` where each passes the other inside both, `touch`
 * where an end of one lies on the other, a shared stretch included, and `null` where they
 * stay apart.
 *
 * @param rounding How far each coordinate may be off.
 */
export function segmentsMeet(
  a: PlanarPoint, b: PlanarPoint, c: PlanarPoint, d: PlanarPoint, rounding: number = 0,
): "cross" | "touch" | null {
  if (
    planarSide(c, d, a, rounding) * planarSide(c, d, b, rounding) < 0 &&
    planarSide(a, b, c, rounding) * planarSide(a, b, d, rounding) < 0
  )
    return "cross";
  return pointOnSegment(a, c, d, rounding) || pointOnSegment(b, c, d, rounding) ||
      pointOnSegment(c, a, b, rounding) || pointOnSegment(d, a, b, rounding)
    ? "touch"
    : null;
}
