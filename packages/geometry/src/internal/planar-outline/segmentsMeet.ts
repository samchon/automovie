import type { PlanarPoint } from "./PlanarPoint";
import { planarSide } from "./planarSide";
import { pointOnSegment } from "./pointOnSegment";

/**
 * How two closed segments meet: `cross` where each passes the other inside both, `touch`
 * where an end of one lies on the other, a shared stretch included, and `null` where they
 * stay apart. Two that cross by their exact coordinates never count as apart.
 *
 * @param rounding How far each coordinate may be off.
 */
export function segmentsMeet(
  a: PlanarPoint, b: PlanarPoint, c: PlanarPoint, d: PlanarPoint, rounding: number = 0,
): "cross" | "touch" | null {
  if (cross(rounding)) return "cross";
  if (
    pointOnSegment(a, c, d, rounding) || pointOnSegment(b, c, d, rounding) ||
    pointOnSegment(c, a, b, rounding) || pointOnSegment(d, a, b, rounding)
  )
    return "touch";
  return rounding > 0 && cross(0) ? "cross" : null;

  function cross(slack: number): boolean {
    return (
      planarSide(c, d, a, slack) * planarSide(c, d, b, slack) < 0 &&
      planarSide(a, b, c, slack) * planarSide(a, b, d, slack) < 0
    );
  }
}
