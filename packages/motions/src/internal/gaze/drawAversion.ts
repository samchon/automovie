import { AVERSION_BOUNDS } from "./AVERSION_BOUNDS";
import type { GlanceAversion } from "./GlanceAversion";

/**
 * Where a speaker's look away goes, by a draw in [0, 1): the first aversion
 * whose summed share passes the draw.
 */
export function drawAversion(draw: number): GlanceAversion {
  for (const [direction, upTo] of AVERSION_BOUNDS)
    if (draw < upTo) return direction;
  return "right";
}
