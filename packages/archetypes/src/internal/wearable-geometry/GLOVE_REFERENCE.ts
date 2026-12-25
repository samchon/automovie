import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";

type Row = Readonly<Partial<Record<AutoMovieArchetypeGlove.Dimension, number>>>;

/**
 * What a glove measures where its author says nothing, by kind, metres and
 * degrees.
 *
 * Lengths and widths that `GLOVE_RULES` bounds stand at the rules' greatest
 * values, except the web's: its greatest depth does not fit beside the greatest
 * thumb. The rest is estimated; the rules leave it to the maker.
 */
export const GLOVE_REFERENCE = {
  fielder: {
    length: 13 * AutoMovieArchetypeUnits.INCH,
    width: 7.75 * AutoMovieArchetypeUnits.INCH,
    middleLength: 11.75 * AutoMovieArchetypeUnits.INCH,
    ringLength: 10.75 * AutoMovieArchetypeUnits.INCH,
    littleLength: 9 * AutoMovieArchetypeUnits.INCH,
    thumbLength: 7.75 * AutoMovieArchetypeUnits.INCH,
    webTop: 4.5 * AutoMovieArchetypeUnits.INCH,
    webBottom: 3.5 * AutoMovieArchetypeUnits.INCH,
    webDepth: 0.115,
    webThickness: 0.003,
    webGap: 0.002,
    heelLength: 2.25 * AutoMovieArchetypeUnits.INCH,
    thumbWidth: 0.05,
    fingerRoot: 0.16,
    tipLength: 0.02,
    tipShare: 0.6,
    corner: 0.01,
    leather: 0.004,
    strapWidth: 0.04,
    backOpening: 0.04,
    foldAngle: 180,
  },
  catcher: {
    length: 15.5 * AutoMovieArchetypeUnits.INCH,
    thumbLength: 0.27,
    webTop: 6 * AutoMovieArchetypeUnits.INCH,
    webBottom: 4 * AutoMovieArchetypeUnits.INCH,
    webDepth: 0.14,
    webThickness: 0.003,
    webGap: 0.002,
    heelLength: 0.085,
    thumbWidth: 0.075,
    fingerRoot: 0.2,
    tipLength: 0.04,
    tipShare: 0.6,
    corner: 0.012,
    leather: 0.008,
    strapWidth: 0.04,
    backOpening: 0.04,
    foldAngle: 180,
  },
} as const satisfies Readonly<Record<AutoMovieArchetypeGlove.Kind, Row>>;
