import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createEquidArchetype } from "../../../internal/equine-equipment/createEquidArchetype";
import type { AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";

/** Use measurements at the stated age. Age alone cannot determine growth. */
export namespace AutoMovieArchetypeFoal {
  export const ARCHETYPE = "foal";
  /** Six-month weaning boundary in days. */
  export const WEANING = 183;
  export type IParams = AutoMovieArchetypeEquine.IParams & { age: number };

  /** Declare the body and the equipment worn at rest. */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeEquine.Affordance> {
    return createEquidArchetype(ARCHETYPE, params, seed, { age: params.age, maximum: WEANING });
  }
}
