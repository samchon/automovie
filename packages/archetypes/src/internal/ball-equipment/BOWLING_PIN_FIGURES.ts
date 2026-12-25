import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";

const { INCH } = AutoMovieArchetypeUnits;

/**
 * The ten-pin's own sizes, metres: the base, the widest and the narrowest row of
 * the USBC Bowling Pin Dimensions table and its round top.
 *
 * @reference USBC, Equipment Specifications Manual, bowling pins, "Design",
 *   https://bowl.com/getmedia/7b8b2ee2-cd3a-4fe1-ba31-1389d8fc9bbf/es_manual.pdf:
 *   15 in high, its top "a uniform arc with a radius of 1.273 inches", 1/32 inch
 *   either way.
 */
export const BOWLING_PIN_FIGURES: Readonly<
  Record<Exclude<AutoMovieArchetypeBowlingPin.Dimension, "mass">, number>
> = {
  height: 15 * INCH,
  baseDiameter: 2.031 * INCH,
  bellyDiameter: 4.766 * INCH,
  bellyHeight: 4.5 * INCH,
  neckDiameter: 1.797 * INCH,
  neckHeight: 10 * INCH,
  headDiameter: 2 * 1.273 * INCH,
};
