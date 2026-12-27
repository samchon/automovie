import type { AutoMovieArchetypeLiddedCase } from "../../models/props/container/AutoMovieArchetypeLiddedCase";

/** Each maker's case with its board, outer sizes and empty mass, metres and kilograms. */
export const LIDDED_CASE_MODELS = {
  thon60: caseOf(0.6, 0.007, 10.5),
  flyht120: caseOf(1.2, 0.01, 25.6),
} satisfies Readonly<
  Record<string, Readonly<Record<AutoMovieArchetypeLiddedCase.Dimension, number>>>
>;

/** A case of boards of one thickness, 0.4 m high and deep inside. */
function caseOf(inside: number, wall: number, mass: number) {
  return {
    width: inside + 2 * wall,
    height: 0.4 + 2 * wall,
    depth: 0.4 + 2 * wall,
    wall,
    mass,
  };
}
