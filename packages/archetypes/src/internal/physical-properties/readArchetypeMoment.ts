import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";

import { aboutMassArchetype } from "./aboutMassArchetype";
import { visualOnlyMassArchetype } from "./visualOnlyMassArchetype";

/** Measure inertia through the given axis for a model with physical mass. */
export function readArchetypeMoment(
  model: { readonly archetype: string },
  properties: AutoMovieArchetypeMass.IProperties | null,
  through: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): number {
  if (properties === null)
    throw visualOnlyMassArchetype(model.archetype);
  return aboutMassArchetype(properties, through, direction);
}
