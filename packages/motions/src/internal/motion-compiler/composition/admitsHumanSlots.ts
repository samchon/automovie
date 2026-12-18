import type { IAutoMovieMotionHumanAuthoring } from "@automovie/interface";

import type { HumanSlot } from "./HumanSlot";
import { selectHumanSlots } from "./selectHumanSlots";

/**
 * Test earlier admission without observing the wrapped value or introducing
 * another pose layer. A suppressed slot cannot authorize any later work.
 */
export function admitsHumanSlots(
  slots: readonly number[],
  base: IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined,
  parts: readonly HumanSlot[],
): boolean {
  return selectHumanSlots(slots, base, parts) !== undefined;
}
