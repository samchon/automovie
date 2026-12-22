import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/** The hands of a performer whose fingers are laid after the arm is placed: on something, or to point and swipe. */
export function contactHands(actions: readonly IHumanAction[], id: string): ReadonlySet<AutoMovieHumanSide> {
  const sides = new Set<AutoMovieHumanSide>();
  for (const { row, parts, score } of actions) {
    if (row.performer !== id) continue;
    for (const { side } of score?.contacts ?? []) sides.add(side);
    for (const part of parts)
      if (part.type === "pressSites" && part.props.arms === "kept" && part.props.side)
        sides.add(part.props.side);
      else if (part.type === "handClose" || part.type === "handDriveHeld" || part.type === "reachPoint" ||
          part.type === "traceSwipe" || (part.type === "handSequence" &&
          part.props.keys.some((key) => key.digits.some((digit) => digit.type === "contact"))))
        sides.add(part.props.side);
  }
  return sides;
}
