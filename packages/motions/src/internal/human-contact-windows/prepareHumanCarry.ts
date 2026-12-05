import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
import { humanMotionDrives } from "../held-stroke/humanMotionDrives";
import { FADE as HUMAN_SEGMENT_CLOCK_FADE } from "../action-placement/human-segment-clock/FADE";

/**
 * The holds that ride an action at a film second: those an earlier action left
 * in a hand it does not drive. Earlier riding holds retain priority through
 * their takeover fade.
 *
 * A hold rides only once its carry can be captured: its capture instant, the
 * later of its start and its source action's end, must have passed, or be now
 * with that source ending before the carrier does. A carry is captured from
 * its source action's last pose, so a hold that a later action takes at the
 * carrier's boundary would make that capture evaluate the later action, whose
 * own carries capture the first hold again.
 */
export function prepareHumanCarry(
  holds: readonly IAutoMovieMotionHumanSegment.IHeld[],
  segment: Pick<
    IAutoMovieMotionHumanSegment,
    "entry" | "motion" | "end" | "entryTime"
  >,
): (t: number) => readonly IAutoMovieMotionHumanSegment.IHeld[] {
  const driven: Readonly<
    Record<IAutoMovieMotionHumanSegment.IHeld["side"], boolean>
  > = {
    left: humanMotionDrives(segment.motion, "left"),
    right: humanMotionDrives(segment.motion, "right"),
  };
  const riders: readonly IRider[] = holds
    .filter(
      (held: IAutoMovieMotionHumanSegment.IHeld): boolean =>
        !driven[held.side] && held.source?.entry !== segment.entry,
    )
    .map((held: IAutoMovieMotionHumanSegment.IHeld): IRider => {
      // A prop held from the film's start is captured from the initial
      // posture, before any action.
      const captured: number =
        held.source === undefined
          ? -Infinity
          : Math.max(held.start, held.source.end);
      const side: number = held.side === "left" ? 1 : 2;
      const riding: boolean = held.riding === true;
      return {
        held,
        side,
        blocks: riding ? side : 0,
        start: held.start,
        captured,
        // Captured at the carrier's own second, from an action that ends
        // before it.
        opens: held.source === undefined || held.source.end < segment.end,
        end:
          riding
            ? held.end + HUMAN_SEGMENT_CLOCK_FADE
            : segment.entryTime < held.end
              ? Infinity
              : held.end,
      };
    });
  return (t: number): readonly IAutoMovieMotionHumanSegment.IHeld[] => {
    const held: IAutoMovieMotionHumanSegment.IHeld[] = [];
    let blocked: number = 0;
    for (const rider of riders) {
      const { captured, opens, start, end, side, blocks }: IRider = rider;
      if (
        !((captured < t || (captured === t && opens)) && start <= t && t < end)
      )
        continue;
      if ((blocked & side) === 0) held.push(rider.held);
      blocked |= blocks;
    }
    return held;
  };
}

/**
 * A hold as an action carries it.
 */
interface IRider {
  /** The hold. */
  held: IAutoMovieMotionHumanSegment.IHeld;

  /** The bit for its hand. */
  side: number;

  /** The hand it blocks for later holds, if it rides a carrier. */
  blocks: number;

  /** The film second it starts. */
  start: number;

  /** The film second its carry is captured at. */
  captured: number;

  /** Whether it rides at the second it is captured at. */
  opens: boolean;

  /** The film second it stops riding. */
  end: number;
}
