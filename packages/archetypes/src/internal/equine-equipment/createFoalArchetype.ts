import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeFoal } from "../../models/animals/equine/AutoMovieArchetypeFoal";
import { FOAL_MEASURES } from "../equine-body-placement/FOAL_MEASURES";
import { createEquidArchetype } from "./createEquidArchetype";

/**
 * A foal at its own sizes, or at the mean sizes of its age where the author
 * states an age alone.
 *
 * An age without a measured row has no body to declare. The compiler then
 * reports it as an option that the measured ages do not have.
 *
 * @param weaning The greatest age of a foal, days.
 */
export function createFoalArchetype(
  family: string,
  params: AutoMovieArchetypeFoal.IParams,
  weaning: number,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeEquine.Affordance> {
  const foal = { age: params.age, maximum: weaning };
  if (params.withersHeight !== undefined)
    return createEquidArchetype(family, params, seed, foal);
  const measure = FOAL_MEASURES.find(({ age }) => age === params.age);
  if (measure === undefined)
    return {
      type: "model", location: params.location, id: params.id ?? family, name: family,
      draw: {
        family, units: {}, seed,
        choices: { age: {
          value: String(params.age),
          options: Object.fromEntries(FOAL_MEASURES.map(({ age }) => [String(age), {}])),
        } },
      },
      parts: [], physics: null,
    };
  const { withersHeight, girth, mass } = measure;
  return createEquidArchetype(
    family,
    { ...params, withersHeight, girth, mass },
    seed,
    foal,
  );
}
