import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { HORSE_BODY } from "../../../internal/quadruped-anatomy/HORSE_BODY";
import { PONY_RECIPE_MEASURES } from "../../../internal/quadruped-anatomy/PONY_RECIPE_MEASURES";
import { createEquidArchetype } from "../../../internal/tack/createEquidArchetype";
import type { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import { declareEquidPart } from "../../../internal/animal-parts/declareEquidPart";

/** A pony of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypePony {
  export const ARCHETYPE = "pony";
  /** Brooks et al. cohort means. Mass and limb proportions remain independent. */
  export const MEASURES = PONY_RECIPE_MEASURES;
  export type Breed = keyof typeof MEASURES;
  export type IParams = AutoMovieArchetypeEquid.IParams;

  /** Declare the body and the equipment worn at rest. */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeEquid.Affordance> {
    return createEquidArchetype(ARCHETYPE, params, seed);
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    body: HORSE_BODY,
    withersHeight: 1.2954,
    girth: 1.6256,
    mass: 327.5,
    saddleBehind: 0.45,
  } as const;

  /** Parameters for the pure declarative pony part template. */
  export type IPartParams = AutoMovieArchetypeEquid.IPartParams;

  /** Declare a pure composable pony part assembly with pony reference defaults. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareEquidPart({
      withersHeight: params.withersHeight ?? REFERENCE.withersHeight,
      girth: params.girth ?? REFERENCE.girth,
      massKg: params.massKg ?? REFERENCE.mass,
      earLength: params.earLength ?? 0.14,
      saddleAttachment: params.saddleAttachment,
      headAttachment: params.headAttachment,
      neckAttachment: params.neckAttachment,
      drawing: params.drawing,
    });
  }
}
