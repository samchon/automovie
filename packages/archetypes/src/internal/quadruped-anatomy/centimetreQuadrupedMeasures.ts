import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

/**
 * A reference's withers height and girth, read in centimetres, as the metre
 * dimensions a quadruped model fixes.
 */
export function centimetreQuadrupedMeasures(
  measures: Readonly<{ withers: number; girth: number }>,
): { withersHeight: number; girth: number } {
  return {
    withersHeight: measures.withers * AutoMovieArchetypeUnits.CENTIMETRE,
    girth: measures.girth * AutoMovieArchetypeUnits.CENTIMETRE,
  };
}
