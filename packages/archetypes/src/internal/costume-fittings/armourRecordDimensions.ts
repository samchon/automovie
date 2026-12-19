import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { PRODUCT } from "../model-laws/PRODUCT";

/**
 * A record's height, width, depth and mass, centimetres and grams.
 */
export function armourRecordDimensions(
  height: number,
  width: number,
  depth: number,
  grams: number,
): Readonly<Partial<Record<AutoMovieArchetypeArmour.Dimension, number>>> {
  const centimetres = (value: number): number =>
    AutoMovieCoreModelCompiler.derive(PRODUCT, {
      a: value,
      b: AutoMovieArchetypeUnits.CENTIMETRE,
    });
  return {
    height: centimetres(height),
    width: centimetres(width),
    depth: centimetres(depth),
    mass: AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 1, powers: { grams: { power: 1, per: 1000 } } }] },
      { grams },
    ),
  };
}
