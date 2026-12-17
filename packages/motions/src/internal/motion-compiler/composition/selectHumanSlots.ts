import type { IAutoMovieMotionHumanAuthoring } from "@automovie/interface";

import type { HumanSlot } from "./HumanSlot";

/**
 * Collect the accepted outcomes of earlier places in order, without reading
 * their values. A refused or suppressed one selects nothing at all.
 */
export function selectHumanSlots(
  slots: readonly number[],
  base: IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined,
  parts: readonly HumanSlot[],
): readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] | undefined {
  const selected: IAutoMovieMotionHumanAuthoring.IPartOutcome[] = [];
  for (const slot of slots) {
    const held: HumanSlot = slot === 0 ? base : parts[slot - 1];
    if (held === undefined) return undefined;
    const outcomes: readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] =
      isGroup(held) ? held : [held];
    for (const outcome of outcomes) {
      if ("success" in outcome && !outcome.success) return undefined;
      selected.push(outcome);
    }
  }
  return selected;
}

function isGroup(
  held: NonNullable<HumanSlot>,
): held is readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] {
  return Array.isArray(held);
}
