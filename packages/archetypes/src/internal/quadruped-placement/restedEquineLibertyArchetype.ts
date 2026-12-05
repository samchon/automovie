import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeEquineLibertyCue } from "../../animals/AutoMovieArchetypeEquineLibertyCue";

import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";

import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedRestPlan";

import { ofQuadrupedCarriage } from "./ofQuadrupedCarriage";

/**
 * A shared rest's parameters at a placement: the authored rest with the horse's
 * own carriers and the floor under the placement.
 */
export function restedEquineLibertyArchetype<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  placement: IAutoMovieTransform,
  rest: AutoMovieArchetypeEquineLibertyCue.Rest,
): AutoMovieArchetypeQuadrupedRestPlan.IParams {
  const carriers: ReturnType<typeof ofQuadrupedCarriage> =
    ofQuadrupedCarriage(animal, AutoMovieArchetypeQuadruped.species(animal));
  return {
    ...rest,
    floorY: -placement.translation.y,
    parts: carriers.parts,
    contacts: carriers.contacts,
  };
}
