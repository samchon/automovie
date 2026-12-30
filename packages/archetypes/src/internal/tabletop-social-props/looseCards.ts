import type { IAutoMovieCompilerCollection } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";

/** A loose deck has no enclosing model on which to report a rejected count. */
export function looseCards<T>(
  collection: IAutoMovieCompilerCollection,
  cards: number,
  build: (index: number) => T,
): AutoMovieArchetypeTabletopSocialProps.Deck<T> {
  const result = collection(cards, 0, MOST_COPIES, build);
  if (!result.success)
    return {
      success: false,
      value: [],
      errors: [{
        domain: "archetype",
        kind: "parameter",
        archetype: "tabletopSocialProps",
        axis: "cards",
        feasible: { kind: "range", minimum: 0, maximum: MOST_COPIES, whole: true, unit: "" },
        severity: "error",
        path: "cards",
        value: cards,
        expected: `An integer from 0 to ${MOST_COPIES}.`,
        reason: "Each separate card needs a whole index in the collection.",
        fix: "State a whole number of cards in range.",
      }],
    };
  return { success: true, value: result.value };
}
