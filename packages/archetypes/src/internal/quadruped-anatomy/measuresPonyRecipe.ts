import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import type { IEquineSegmentsBreed } from "../equine-body-placement/IEquineSegmentsBreed";

/**
 * A pony breed's published withers height and girth as equid dimensions.
 *
 * @param breed The breed's means, centimetres.
 * @returns The withers height and girth, metres.
 */
export function measuresPonyRecipe(
  breed: IEquineSegmentsBreed,
): Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>> {
  return {
    withersHeight: breed.withers * AutoMovieArchetypeUnits.CENTIMETRE,
    girth: breed.girth * AutoMovieArchetypeUnits.CENTIMETRE,
  };
}
