import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/** Keep successive poses of this hand on the same side of the wrist fit. */
export function contactHands(
  actions: readonly IHumanAction[],
  id: string,
): ReadonlySet<AutoMovieHumanSide> {
  const sides = new Set<AutoMovieHumanSide>();
  for (const { row, parts } of actions) {
    if (row.performer !== id) continue;
    for (const part of parts)
      if (
        part.type === "pressSites" &&
        part.props.arms === "kept" &&
        part.props.side
      )
        sides.add(part.props.side);
      else if (part.type === "handFasten" ||
          part.type === "handClose" || part.type === "handDriveHeld" || (part.type === "handSequence" &&
          part.props.keys.some((key) => key.digits.some((digit) => digit.type === "contact"))))
        sides.add(part.props.side);
  }
  return sides;
}
