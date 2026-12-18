import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";

/**
 * A reference's withers height and girth, read in centimetres, as the metre
 * dimensions a quadruped model fixes.
 */
export function centimetreQuadrupedMeasures(
  measures: Readonly<{ withers: number; girth: number }>,
): { withersHeight: number; girth: number } {
  return {
    withersHeight: sumArchetypeTerms([
      AutoMovieArchetypeUnits.CENTIMETRE,
      measures.withers,
    ]),
    girth: sumArchetypeTerms([
      AutoMovieArchetypeUnits.CENTIMETRE,
      measures.girth,
    ]),
  };
}
