import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";

/**
 * What a crosse measures where its author says nothing.
 *
 * The head takes the least length and width of the rule. The ball is 20 cm
 * round, between the 19.7 and 20.3 cm of Sixes Rule 2.1.1. No source states the
 * rim, the strings or the pocket, which are estimated.
 *
 * @reference [World Lacrosse, Sixes Rules 2026-2028, 2.1.1 and 2.2.1](https://worldlacrosse.sport/wp-content/uploads/2026/05/26-28-Sixes-Rule-Book_v2_0526.pdf):
 *   the ball, and the head's least length and width
 */
export const LACROSSE_CROSSE_REFERENCE = {
  head: 0.254,
  width: 0.15,
  rim: 0.007,
  string: 0.0015,
  pocketDepth: 0.045,
  ballDiameter: 0.0637,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeLacrosseCrosse.Dimension, number>>
>;
