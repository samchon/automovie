import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";
import * as EquineSegments from "../../equine-body-placement/EquineSegments";

function measures(
  breed: EquineSegments.IBreed,
): Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>> {
  return {
    withersHeight: breed.withers * AutoMovieArchetypeUnits.CENTIMETRE,
    girth: breed.girth * AutoMovieArchetypeUnits.CENTIMETRE,
  };
}

export { measures as ponyRecipeMeasures };
