import type { AutoMovieArchetypeLiddedCase } from "../../models/props/container/AutoMovieArchetypeLiddedCase";

/**
 * The build of a case. The latches, the corner strips and the colors are
 * authored; the makers name them and give no size.
 *
 * @reference Bax Music, flight case hinges, Adam Hall 2508,
 *   https://www.bax-shop.co.uk/flight-case-materials/flight-case-hinges: its
 *   opening of 95 degrees.
 */
export const LIDDED_CASE_BUILD: AutoMovieArchetypeLiddedCase.IBuild = {
  opening: 95,
  latch: {
    apart: 0.6,
    width: 0.05,
    height: 0.06,
    thickness: 0.003,
    base: 0.2,
    keeper: 0.6,
    turn: 120,
    release: 0.5,
  },
  corner: { leg: 0.03, thickness: 0.002 },
  boardColor: "#4a3328",
  fittingColor: "#b7babd",
};
