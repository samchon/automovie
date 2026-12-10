import type {
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanChannelClaims } from "../../action-channels/humanChannelClaims";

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

/** Admit an overlay only where the earlier overlays leave its channels free. */
export function requireUnclaimed(
  person: IAutoMovieMotionHumanSegment.IPerson,
  overlay: Pick<IAutoMovieMotionHumanSegment.IOverlay, "index" | "entryTime" | "end" | "channels" | "name" | "id">,
): void {
  for (let i: number = 0; i < overlay.index; ++i) {
    const other: IAutoMovieMotionHumanSegment.IOverlay = person.overlays[i]!;
    const start: number = Math.max(overlay.entryTime, other.entryTime);
    if (Math.min(overlay.end, other.end) <= start + 1e-9) continue;

    const shared: AutoMovieMotionHumanChannelClaim[] =
      overlay.channels.filter(
        (c: AutoMovieMotionHumanChannelClaim): boolean =>
          humanChannelClaims(other.channels, c) ||
          other.channels.some(
            (o: AutoMovieMotionHumanChannelClaim): boolean =>
              humanChannelClaims([c], o),
          ),
      );
    if (shared.length !== 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "channel",
        axis: "over",
        value: shared,
        reason: `${overlay.name} claims ${overlay.channels.join(", ")} while ${other.name} (${other.id}) claims ${other.channels.join(", ")}: both take ${shared.join(", ")} from ${start.toFixed(2)} s`,
        fix: `give one of them the other hand, or let ${other.name} end first (put ${overlay.name} after it in the same overlay)`,
      });
  }
}
