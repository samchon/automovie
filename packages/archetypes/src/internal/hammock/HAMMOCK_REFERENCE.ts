import type { AutoMovieArchetypeHammock } from "../../models/props/household/AutoMovieArchetypeHammock";

/** The sizes are estimates that an author can state over. */
export const HAMMOCK_REFERENCE: Readonly<
  Record<AutoMovieArchetypeHammock.Dimension, number>
> = {
  span: 3.2,
  anchorHeight: 1.5,
  postDiameter: 0.09,
  bedLength: 2,
  bedWidth: 0.9,
  bedThickness: 0.02,
  barHeight: 0.95,
  sag: 0.3,
  barDiameter: 0.035,
  ropeDiameter: 0.01,
  swing: 60,
  mass: 38,
};
