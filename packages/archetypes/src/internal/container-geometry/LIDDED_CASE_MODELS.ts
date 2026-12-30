import type { AutoMovieArchetypeLiddedCase } from "../../models/props/container/AutoMovieArchetypeLiddedCase";

/** Each maker's case with its board, outer sizes and empty mass, metres and kilograms. */
export const LIDDED_CASE_MODELS = {
  // The published internal dimensions include neither of the two enclosing boards.
  thon60: { width: 0.614, height: 0.414, depth: 0.414, wall: 0.007, mass: 10.5 },
  flyht120: { width: 1.22, height: 0.42, depth: 0.42, wall: 0.01, mass: 25.6 },
} satisfies Readonly<
  Record<string, Readonly<Record<AutoMovieArchetypeLiddedCase.Dimension, number>>>
>;
