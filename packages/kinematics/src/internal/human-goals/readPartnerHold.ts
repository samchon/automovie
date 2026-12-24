import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieMotionHumanMeeting as Meeting,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPartnerHold } from "./IPartnerHold";

/**
 * Read when a hand touches its partner.
 *
 * A touch closes and opens where it says, else with its link. A touch with a
 * start of its own takes the phase before it for the way there and leaves the
 * hand to what comes before. The way back takes the phase after the touch.
 *
 * @param link The link that names the touch.
 * @reference `IAutoMovieMotionHumanMeeting.ILinkHold`
 */
export function readPartnerHold(
  row: Reader.IAction,
  link: Pick<Meeting.ILink<string>, "partner" | "start" | "end">,
  hold: Meeting.ILinkHold<string>,
  side: AutoMovieHumanSide,
): IAutoMovieResult<IPartnerHold, IAutoMovieCompilerFinding, null> {
  const arrival: string = hold.start ?? link.start;
  const departure: string | undefined = hold.end ?? link.end;
  const closes: number | undefined = row.instants.find(
    ({ name }) => name === arrival,
  )?.filmSecond;
  const opens: number | undefined = departure === undefined
    ? closes === undefined
      ? undefined
      : Math.max(closes, row.interval.end)
    : row.instants.find(({ name }) => name === departure)?.filmSecond;
  if (closes === undefined || opens === undefined || opens < closes)
    return motionFailure("motion.link", "timing", link.partner, "a touch that closes before it opens",
      "The touch names an instant that its act does not have, or opens before it closes.",
      [row.action, "holds", hold.on.site]);
  let before: Reader.IAction["instants"][number] | undefined;
  let after: Reader.IAction["instants"][number] | undefined;
  for (const instant of row.instants) {
    const { filmSecond } = instant;
    if (hold.start !== undefined && filmSecond >= row.entry && filmSecond < closes &&
        (!before || filmSecond > before.filmSecond)) before = instant;
    if (
      departure !== undefined &&
      filmSecond > opens &&
      (!after ||
      filmSecond < after.filmSecond)
    )
      after = instant;
  }
  return {
    success: true,
    value: {
      row,
      hold,
      partner: link.partner,
      side,
      names: {
        begin: before?.name,
        arrival,
        departure,
        end: after?.name ?? departure,
      },
      begin: before?.filmSecond ?? Math.min(row.entry, closes),
      arrival: closes,
      departure: opens,
      end: after?.filmSecond ?? opens,
    },
  };
}
