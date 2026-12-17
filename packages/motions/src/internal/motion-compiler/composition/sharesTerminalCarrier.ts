import type { IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";

/** First terminal plant on each side decides whether both feet end on the same moving prop. */
export function sharesTerminalCarrier(
  contacts: readonly IAutoMovieMotionHumanPreparedContact[],
): boolean {
  let left: IAutoMovieMotionHumanPreparedContact["support"] | undefined;
  let right: IAutoMovieMotionHumanPreparedContact["support"] | undefined;
  for (const contact of contacts) {
    if (contact.kind !== "plant" || contact.end !== 1) continue;
    if (contact.part === "leftFoot") left ??= contact.support;
    else if (contact.part === "rightFoot") right ??= contact.support;
    if (left !== undefined && right !== undefined)
      return left.kind === "prop" &&
        right.kind === "prop" &&
        left.subject === right.subject;
  }
  return false;
}
