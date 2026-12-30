import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { quotient } from "../authored-measures/quotient";
import { SIEGE_ENGINE_REFERENCE } from "./SIEGE_ENGINE_REFERENCE";

type Shares<Section extends AutoMovieArchetypeSiegeEngine.Dimension> = Readonly<
  Record<Section, IAutoMovieModelDeclaration.IArithmetic<never>>
>;

/** Timbers of these sizes on an engine of this long arm, as shares of the arm. */
const timbers = <Section extends AutoMovieArchetypeSiegeEngine.Dimension>(
  arm: number,
  sizes: Readonly<Record<Section, number>>,
): Shares<Section> =>
  Object.fromEntries(
    Object.entries<number>(sizes).map(([key, size]) => [key, quotient<never>(size, arm)]),
  ) as Shares<Section>;

/**
 * How each engine's sections follow its long arm where the author measures none: each is this
 * share of it.
 *
 * The trebuchet's posts and base are those of the engine at Visby, which has a long arm
 * of 6.95 m. The mangonel's posts are those of a traction engine as high as the
 * reference one, 3.5 m at its axle.
 *
 * ESTIMATE: every other section, for which no source was found, on the two reference
 * engines.
 *
 * @reference [Djurfeldt, Reconstructed Medieval Mechanical Artillery](http://www.djurfeldt.com/patrik/artillery.html):
 *   side frames of 200 mm and a ground frame of 250 mm square oak at Visby
 * @reference [Traction Trebuchet, EXARC Journal 2018/3](https://exarc.net/issue-2018-3/at/traction-trebuchet):
 *   uprights 10 to 25 cm thick on engines 1.8 to 3.5 m high, of which the thickest is taken
 */
export const SIEGE_ENGINE_SHARES = {
  trebuchet: {
    ...timbers(6.95, { post: 0.2, beam: 0.25 }),
    ...timbers(SIEGE_ENGINE_REFERENCE.trebuchet.armLength, {
      boxSide: 1,
      buttDiameter: 0.3,
      tipDiameter: 0.08,
      axleDiameter: 0.1,
    }),
  },
  mangonel: timbers(SIEGE_ENGINE_REFERENCE.mangonel.armLength, {
    post: 0.25,
    beam: 0.3,
    buttDiameter: 0.3,
    tipDiameter: 0.3,
    axleDiameter: 0.25,
  }),
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeSiegeEngine.Kind,
    Readonly<Partial<Shares<AutoMovieArchetypeSiegeEngine.Dimension>>>
  >
>;
