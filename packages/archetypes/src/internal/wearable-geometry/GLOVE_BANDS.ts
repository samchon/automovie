import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeGlove } from "../../sport/equipment/AutoMovieArchetypeGlove";
import { GLOVE_OBR_SOURCE } from "./GLOVE_OBR_SOURCE";

/** The band of each free dimension, by kind. */
export const GLOVE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeGlove.Kind,
    Readonly<
      Record<AutoMovieArchetypeGlove.Dimension, IAutoMovieArchetypeBand>
    >
  >
> = {
  fielder: {
    length: AutoMovieArchetypeBand.metres(
      13 * AutoMovieArchetypeUnits.INCH,
      13 * AutoMovieArchetypeUnits.INCH,
      `${GLOVE_OBR_SOURCE}, 3.06: a fielder's glove not more than 13 in from a finger's tip to the heel, the limit the model takes`,
    ),
    width: AutoMovieArchetypeBand.metres(
      7.75 * AutoMovieArchetypeUnits.INCH,
      7.75 * AutoMovieArchetypeUnits.INCH,
      `${GLOVE_OBR_SOURCE}, 3.06: not more than 7 3/4 in wide, the limit the model takes`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.5,
      0.7,
      `${GLOVE_OBR_SOURCE}, 3.06: the glove can be of any weight; no maker's weight was read`,
      true,
    ),
  },
  catcher: {
    length: AutoMovieArchetypeBand.metres(
      15.5 * AutoMovieArchetypeUnits.INCH,
      15.5 * AutoMovieArchetypeUnits.INCH,
      `${GLOVE_OBR_SOURCE}, 3.04: a catcher's mitt not more than 15 1/2 in from top to bottom, the limit the model takes`,
    ),
    width: AutoMovieArchetypeBand.metres(
      2 *
        ((38 * AutoMovieArchetypeUnits.INCH) / Math.PI -
          (15.5 * AutoMovieArchetypeUnits.INCH) / 2),
      2 *
        ((38 * AutoMovieArchetypeUnits.INCH) / Math.PI -
          (15.5 * AutoMovieArchetypeUnits.INCH) / 2),
      `${GLOVE_OBR_SOURCE}, 3.04: not more than 38 in round and 15 1/2 in long, the width of an ellipse of that round and that length`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.6,
      0.9,
      `${GLOVE_OBR_SOURCE}, 3.04: the rule states no weight; no maker's weight was read`,
      true,
    ),
  },
};
