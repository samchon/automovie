import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { SIEGE_ENGINE_REFERENCE } from "./SIEGE_ENGINE_REFERENCE";

type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;
type Laws = Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
>;

const pouchWidth = quantity<Dimension>("pouchWidth");

/** Timbers of these sizes on an engine of this long arm grow with the arm. */
const timbers = (
  arm: number,
  sizes: Readonly<Partial<Record<Dimension, number>>>,
): Laws =>
  Object.fromEntries(
    Object.entries(sizes).map(([key, size]) => [
      key,
      scaled(
        size / arm,
        quantity<Dimension>("armLength"),
      ),
    ]),
  );

const SHARED: Laws = {
  drumDiameter: scaled(1, quantity<Dimension>("beam")),
  pouchDepth: scaled(0.5, pouchWidth),
  pouchWall: scaled(1 / 6, pouchWidth),
};

/**
 * How each engine's sections follow its long arm, and its pouch's sides its
 * width, where the author measures none, metres.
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
export const SIEGE_ENGINE_LAWS: Readonly<
  Record<AutoMovieArchetypeSiegeEngine.Kind, Laws>
> = {
  trebuchet: {
    ...SHARED,
    ...timbers(6.95, { post: 0.2, beam: 0.25 }),
    ...timbers(SIEGE_ENGINE_REFERENCE.trebuchet.armLength, {
      boxSide: 1,
      buttDiameter: 0.3,
      tipDiameter: 0.08,
      axleDiameter: 0.1,
    }),
  },
  mangonel: {
    ...SHARED,
    ...timbers(SIEGE_ENGINE_REFERENCE.mangonel.armLength, {
      post: 0.25,
      beam: 0.3,
      buttDiameter: 0.3,
      tipDiameter: 0.3,
      axleDiameter: 0.25,
    }),
  },
};
