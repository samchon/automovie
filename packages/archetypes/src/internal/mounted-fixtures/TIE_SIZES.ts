import type { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * A crosstie's section as laid, depth by face, and its length, metres.
 *
 * @reference University of Kentucky FOR-108, Producing and Inspecting Railroad
 *   Crossties,
 *   https://publications.mgcafe.uky.edu/sites/publications.ca.uky.edu/files/FOR108.pdf:
 *   the three sections and the three lengths.
 */
export const TIE_SIZES: Readonly<ITieSizes> = {
  section: {
    "7x9in": {
      height: 7 * AutoMovieArchetypeUnits.INCH,
      width: 9 * AutoMovieArchetypeUnits.INCH,
    },
    "6x8in": {
      height: 6 * AutoMovieArchetypeUnits.INCH,
      width: 8 * AutoMovieArchetypeUnits.INCH,
    },
    "7x8in": {
      height: 7 * AutoMovieArchetypeUnits.INCH,
      width: 8 * AutoMovieArchetypeUnits.INCH,
    },
  },
  length: {
    "8ft6in": { length: 8.5 * AutoMovieArchetypeUnits.FOOT },
    "8ft": { length: 8 * AutoMovieArchetypeUnits.FOOT },
    "9ft": { length: 9 * AutoMovieArchetypeUnits.FOOT },
  },
};

interface ITieSizes {
  section: Readonly<Record<AutoMovieArchetypeObstacle.Section, Figures>>;
  length: Readonly<Record<AutoMovieArchetypeObstacle.TieLength, Figures>>;
}

type Figures = Readonly<
  Partial<Record<AutoMovieArchetypeCrosstie.Dimension, number>>
>;
