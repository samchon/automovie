import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { composeHumanPerson } from "../../frame-composition/composeHumanPerson";
import { cutHolds } from "../../human-contact-windows/human-performance-contacts/cutHolds";
import { recordHumanMotionFinding } from "../../human-refusal-diagnostics/recordHumanMotionFinding";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { locate as humanPerformanceOverlaysLocate } from "./locate";
import { requireYielded as humanPerformanceOverlaysRequireYielded } from "./requireYielded";

/**
 * Check the active spans of carriers that specify their own channel
 * ownership. Placement can add or cut another action after admitting an
 * overlay.
 * Parameter person: The performer with every action and overlay placed.
 * Parameter state: Records the finding and the first blocked film second.
 */
export function validate(
  person: IAutoMovieMotionHumanSegment.IPerson,
  state: Pick<IHumanPerformanceState, "diagnostics" | "clipped">,
): void {
  const overlays: IAutoMovieMotionHumanSegment.IOverlay[] = [
    ...person.overlays,
  ].sort((a, b): number => a.entryTime - b.entryTime || a.entry - b.entry);
  let active: readonly IAutoMovieMotionHumanSegment.IOverlay[] = [];
  let cursor: number = 0;
  let clipped: boolean = false;
  for (const [index, carrier] of person.segments.entries()) {
    const next: number = person.segments[index + 1]?.entryTime ?? Infinity;
    if (next <= carrier.entryTime || carrier.motion.yields === undefined)
      continue;

    while (cursor < overlays.length && overlays[cursor]!.entryTime < next) {
      const overlay: IAutoMovieMotionHumanSegment.IOverlay =
        overlays[cursor++]!;
      if (overlay.end > carrier.entryTime) active = [...active, overlay];
    }
    active = active.filter(
      (overlay: IAutoMovieMotionHumanSegment.IOverlay): boolean =>
        overlay.end > carrier.entryTime,
    );
    for (const overlay of active) {
      const start: number = Math.max(carrier.entryTime, overlay.entryTime);
      const end: number = Math.min(next, overlay.end);
      const errors: readonly IAutoMovieMotionError[] = humanPerformanceOverlaysRequireYielded(
        carrier, overlay.name, overlay.channels, { start, end },
      );
      if (errors.length === 0) continue;
      // Preserve the prefix up to the first load on a claimed channel.
      for (const error of errors) {
        recordHumanMotionFinding(state, humanPerformanceOverlaysLocate(person, overlay, error));
        overlay.end = Math.min(overlay.end, error.location?.filmTime ?? start);
      }
      state.clipped[overlay.entry] = overlay.end;
      cutHolds(person, overlay.entry, overlay.end).apply();
      clipped = true;
    }
  }
  if (clipped) composeHumanPerson(person);
}
