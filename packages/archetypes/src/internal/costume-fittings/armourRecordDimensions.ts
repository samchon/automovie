import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/**
 * A record's height, width, depth and mass, centimetres and grams.
 */
export function armourRecordDimensions(
  height: number,
  width: number,
  depth: number,
  grams: number,
): Readonly<Partial<Record<AutoMovieArchetypeArmour.Dimension, number>>> {
  return {
    height: height * AutoMovieArchetypeUnits.CENTIMETRE,
    width: width * AutoMovieArchetypeUnits.CENTIMETRE,
    depth: depth * AutoMovieArchetypeUnits.CENTIMETRE,
    mass: grams / 1000,
  };
}
