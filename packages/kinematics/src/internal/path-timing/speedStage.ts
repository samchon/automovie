import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IPathKnot } from "./IPathKnot";
import type { ISpeedLine } from "./ISpeedLine";
import type { ISpeedStage } from "./ISpeedStage";
import type { ITimed } from "./ITimed";
import type { ITimingFailure } from "./ITimingFailure";

/**
 * Project the two-variable stage onto current squared speed x.
 *
 * TOPP-RA 8a2a9252 python/toppra/constraint/linear_joint_acceleration.py:72–90,
 * linear_constraint.py:138–148 and tests/tests/constraint/test_joint_acceleration.py:68–93.
 * For next speed squared y, u=(y-x)/(2 ds). Substitute in q' u + q'' x
 * at the left knot and q' u + q'' y at the right. A y exists exactly where
 * every lower line lies below every upper line. Nondecreasing bounds let
 * greedy forward choices attain componentwise extrema. Decline other grids.
 */
export function speedStage(
  left: IPathKnot,
  right: IPathKnot,
  nextLow: number,
  nextHigh: number,
  index: number,
): ITimed<ISpeedStage> | ITimingFailure {
  const twice: number = 2 * (right.position - left.position);
  // Reject non-positive or binary64-overflowing knot span.
  if (twice <= 0 || Math3.overflowsBinary64(twice))
    return { success: false, type: "input", index };
  const lower: ISpeedLine[] = [{ slope: 0, offset: nextLow }];
  const upper: ISpeedLine[] = [{ slope: 0, offset: nextHigh }];
  let low: number = left.minimum * left.minimum;
  let high: number = left.maximum * left.maximum;
  for (let side: number = 0; side < 2; side++) {
    const end: boolean = side === 1;
    for (const { tangent, curvature, minimum, maximum } of (end ? right : left).limits) {
      const dx: number = (end ? 0 : curvature * twice) - tangent;
      const dy: number = tangent + (end ? curvature * twice : 0);
      // Reject binary64 overflow in linearized stage coefficients.
      if (Math3.overflowsBinary64(dx) || Math3.overflowsBinary64(dy))
        return { success: false, type: "uncertain", index };
      if (dy === 0 && dx === 0) {
        if (minimum > 0 || maximum < 0)
          return { success: false, type: "timing", index };
        continue;
      }
      const divisor: number = dy === 0 ? dx : dy;
      const a: number = (divisor > 0 ? minimum : maximum) * twice / divisor;
      const b: number = (divisor > 0 ? maximum : minimum) * twice / divisor;
      // Reject binary64 overflow in scaled constraint bounds.
      if (Math3.overflowsBinary64(a) || Math3.overflowsBinary64(b))
        return { success: false, type: "uncertain", index };
      if (dy === 0) {
        low = Math.max(low, a);
        high = Math.min(high, b);
      } else {
        const slope: number = -dx / dy;
        // Reject binary64 overflow in constraint line slope.
        if (Math3.overflowsBinary64(slope)) return { success: false, type: "uncertain", index };
        if (slope < 0) return { success: false, type: "service", index };
        lower.push({ slope, offset: a });
        upper.push({ slope, offset: b });
      }
    }
  }
  for (const bottom of lower)
    for (const top of upper) {
      const slope: number = bottom.slope - top.slope;
      const room: number = top.offset - bottom.offset;
      if (slope === 0) {
        if (room < 0) return { success: false, type: "timing", index };
      } else if (slope < 0) low = Math.max(low, room / slope);
      else high = Math.min(high, room / slope);
    }
  // Reject binary64 overflow in projected squared-speed interval endpoints.
  if (Math3.overflowsBinary64(low) || Math3.overflowsBinary64(high))
    return { success: false, type: "uncertain", index };
  if (low > high) return { success: false, type: "timing", index };
  return { success: true, value: { low, high, lower, upper } };
}
