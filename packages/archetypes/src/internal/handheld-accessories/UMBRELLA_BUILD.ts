import type { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";

/**
 * The build of an umbrella. All but the handle's length is authored: no maker
 * read publishes it.
 *
 * @reference CCOHS, Hand Tool Ergonomics: Tool Design,
 *   https://www.ccohs.ca/oshanswers/ergonomics/handtools/tooldesign.html: the
 *   length it recommends for a tool's handle, about 120 mm, used here for an
 *   umbrella.
 */
export const UMBRELLA_BUILD: Readonly<AutoMovieArchetypeUmbrella.IBuild> = {
  handle: 0.12,
  shaftRadius: 0.006,
  ferrule: 0.03,
  ferruleRadius: 0.004,
  runner: 0.03,
  runnerRadius: 0.012,
  ribs: 8,
  ribThickness: 0.004,
  opening: 75,
  stretcherAt: 0.3,
  stretcher: 0.35,
  stretcherRadius: 0.0015,
  step: 15,
  handleColor: "#3a2a1e",
  metalColor: "#2c2f33",
  ribColor: "#1f2a44",
  canopyColor: "#1f2a44",
};
