import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { handSite } from "../human-goals/handSite";

/** Keep successive poses of this hand on the same side of the wrist fit. */
export function contactHands(actions: readonly IHumanAction[], id: string): ReadonlySet<AutoMovieHumanSide> {
  const sides = new Set<AutoMovieHumanSide>();
  for (const { row, parts } of actions) {
    if (row.performer !== id) continue;
    for (const part of parts)
      if (part.type === "handSequence" &&
          part.props.keys.some((key) => key.digits.some((digit) => digit.type === "contact")))
        sides.add(part.props.side);
  }
  return sides;
}

export function handSites(actions: readonly IHumanAction[], id: string): readonly string[] {
  const sites: Set<string> = new Set();
  for (const { row, parts } of actions) {
    if (row.performer !== id) continue;
    for (const part of parts) {
      if (part.type === "gripDrive")
        sites.add(handSite(part.props.effector.side, part.props.effector.surface));
      if (part.type !== "handSequence") continue;
      const { side, prop, keys } = part.props;
      if (prop !== undefined) sites.add(handSite(side, "grip"));
      for (const key of keys) for (const digit of key.digits)
        if (digit.type === "contact") sites.add(handSite(side, digit.digit));
    }
  }
  return [...sites];
}
