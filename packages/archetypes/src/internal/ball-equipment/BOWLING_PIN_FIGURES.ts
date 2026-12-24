import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { BOWLING_PIN_TOP } from "./BOWLING_PIN_TOP";

const { INCH } = AutoMovieArchetypeUnits;

/**
 * The ten-pin's own sizes, metres: the base, the widest and the narrowest row of
 * the USBC Bowling Pin Dimensions table and its round top.
 */
export const BOWLING_PIN_FIGURES: Readonly<
  Record<Exclude<AutoMovieArchetypeBowlingPin.Dimension, "mass">, number>
> = {
  height: BOWLING_PIN_TOP.height * INCH,
  baseDiameter: 2.031 * INCH,
  bellyDiameter: 4.766 * INCH,
  bellyHeight: 4.5 * INCH,
  neckDiameter: 1.797 * INCH,
  neckHeight: 10 * INCH,
  headDiameter: 2 * BOWLING_PIN_TOP.radius * INCH,
};
