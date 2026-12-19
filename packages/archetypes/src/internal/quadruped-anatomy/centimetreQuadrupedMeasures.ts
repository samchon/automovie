import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * A reference's withers height and girth, read in centimetres, as the metre
 * dimensions a quadruped model fixes.
 */
export function centimetreQuadrupedMeasures(
  measures: Readonly<{ withers: number; girth: number }>,
): { withersHeight: number; girth: number } {
  return {
    withersHeight: AutoMovieArchetypeUnits.CENTIMETRE * measures.withers,
    girth: AutoMovieArchetypeUnits.CENTIMETRE * measures.girth,
  };
}
