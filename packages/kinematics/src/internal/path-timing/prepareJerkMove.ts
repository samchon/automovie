import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { IJerkMove } from "./IJerkMove";
import type { IJerkProfile } from "./IJerkProfile";
import type { ITimed } from "./ITimed";
import type { ITimingFailure } from "./ITimingFailure";

/**
 * Symmetric rest-to-rest specialization of Ruckig 14c9814f
 * src/ruckig/position_third_step1.cpp:25–146,508–526 and
 * include/ruckig/profile.hpp:210–224. See test/test_target.cpp:205–236.
 *
 * With ramp r, plateau h and cruise c, peak speed is j r (r+h).
 * Symmetry gives distance v (2r+h+c). Try the speed limit first, then
 * drop cruise and solve the quadratic or the jerk-only cubic. Stretching
 * time preserves the path and reduces each derivative by its own power.
 */
export function prepareJerkMove(
  move: IJerkMove,
  duration?: number,
): ITimed<IJerkProfile> | ITimingFailure {
  const { from, to, rate, acceleration, jerk } = move;
  if (
    rate <= 0 || acceleration <= 0 || jerk <= 0 ||
    (duration !== undefined && duration < 0)
  ) return { success: false, type: "input", index: 0 };
  const distance: number = Math.abs(to - from);
  if (distance === 0)
    return {
      success: true,
      value: {
        from, to, duration: duration ?? 0, ramp: 0, plateau: 0,
        cruise: duration ?? 0, speed: 0, acceleration: 0, jerk: 0,
      },
    };
  const limited: number = acceleration / jerk;
  let ramp: number = Math.min(limited, Math.sqrt(rate / jerk));
  let plateau: number = Math.max(0, rate / acceleration - ramp);
  let cruise: number = distance / rate - (2 * ramp + plateau);
  if (cruise < 0) {
    cruise = 0;
    ramp = Math.min(limited, Math3.pow(distance / jerk / 2, 1 / 3));
    plateau = ramp < limited
      ? 0
      : Math.max(0, Math.sqrt(distance / acceleration + ramp * ramp / 4) - 1.5 * ramp);
  }
  const minimum: number = 2 * (2 * ramp + plateau) + cruise;
  // Reject degenerate ramp or binary64 overflow in distance/minimum duration.
  if (
    ramp <= 0 ||
    Math3.overflowsBinary64(minimum) ||
    Math3.overflowsBinary64(distance)
  )
    return { success: false, type: "uncertain", index: 0 };
  if (duration !== undefined && duration < minimum)
    return { success: false, type: "timing", index: 0 };
  const seconds: number = duration ?? minimum;
  const scale: number = seconds / minimum;
  ramp *= scale;
  plateau *= scale;
  cruise *= scale;
  const speed: number = (to - from) / (2 * ramp + plateau + cruise);
  const peak: number = speed / (ramp + plateau);
  const slope: number = peak / ramp;
  if (
    Math.abs(speed) <= 0 || Math.abs(speed) > rate ||
    Math.abs(peak) <= 0 || Math.abs(peak) > acceleration ||
    Math.abs(slope) <= 0 || Math.abs(slope) > jerk
  ) {
    // A rounded algebraic minimum can put a derivative one ulp over its
    // cap. Only a free clock may stretch. Recheck every cap on the result.
    if (
      duration === undefined &&
      (Math.abs(speed) > rate ||
      Math.abs(peak) > acceleration ||
      Math.abs(slope) > jerk)
    ) {
      const longer = minimum + minimum * Number.EPSILON;
      // Reject binary64 overflow when nudging the minimum duration by one ulp.
      if (!Math3.overflowsBinary64(longer) && longer > minimum)
        return prepareJerkMove({ from, to, rate, acceleration, jerk }, longer);
    }
    return { success: false, type: "uncertain", index: 0 };
  }
  return {
    success: true,
    value: {
      from,
      to,
      duration: seconds,
      ramp,
      plateau,
      cruise,
      speed,
      acceleration: peak,
      jerk: slope,
    },
  };
}
