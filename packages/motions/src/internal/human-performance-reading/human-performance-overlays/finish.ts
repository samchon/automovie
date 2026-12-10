import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { requireUnclaimed } from "./requireUnclaimed";

/*
 * A planned action placed over its carrier: the channels it claims checked
 * against what the carrier yields and what the other overlays of the same span
 * hold, and the overlay added to its performer. Once the schedule is placed,
 * carriers with instance-specific yields protect their channels for their
 * entire active span.
 */

/**
 * Publish the just-placed overlay's scheduled end and check its claims
 * against earlier placements over the actual shared interval.
 * Parameter person: The performer whose last overlay was just scheduled.
 * Parameter entry: The scheduled overlay, including its resolved end in film
 * seconds.
 * When both overlays use a channel during a shared
 * span.
 */
export function finish(
  person: IAutoMovieMotionHumanSegment.IPerson,
  entry: IAutoMovieScheduleEntry,
): void {
  const overlay: IAutoMovieMotionHumanSegment.IOverlay =
    person.overlays.at(-1)!;
  overlay.end = entry.end;
  if (entry.intent.until?.type === "proximity")
    requireUnclaimed(person, overlay);
}
