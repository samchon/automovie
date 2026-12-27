import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { HORSE_BODY } from "../../../internal/quadruped-anatomy/HORSE_BODY";
import { MULE_RECIPE_ARCHETYPE } from "../../../internal/quadruped-anatomy/MULE_RECIPE_ARCHETYPE";
import { MULE_RECIPE_MEASURES } from "../../../internal/quadruped-anatomy/MULE_RECIPE_MEASURES";
import { AutoMovieArchetypeEquid } from "../equid/AutoMovieArchetypeEquid";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareEquidPart } from "../../../internal/animal-parts/declareEquidPart";

/** A mule of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypeMule {
  export const ARCHETYPE = MULE_RECIPE_ARCHETYPE;
  export type IParams = AutoMovieArchetypeEquid.IParams;

  /** Weighed bare cohorts. For equipped animals supply the complete mass. */
  export const MEASURES = MULE_RECIPE_MEASURES;
  export type Sex = keyof typeof MEASURES;

  /** Preserve the authored limb lengths, ears and total mass. */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeEquid.Affordance> {
    return AutoMovieArchetypeEquid.equid(ARCHETYPE, params, seed);
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    body: HORSE_BODY,
    ...MULE_RECIPE_MEASURES.female,
    saddleBehind: 0.45,
  } as const;

  /** Parameters for the pure declarative mule part template. */
  export interface IPartParams {
    readonly withersHeight?: PartMeasure;
    readonly girth?: PartMeasure;
    readonly massKg?: number;
    readonly earLength?: PartMeasure;
    readonly saddleAttachment?: IAutoMoviePart | IAutoMoviePartUse;
    readonly headAttachment?: IAutoMoviePart | IAutoMoviePartUse;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable mule part assembly over the shared equid rig. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareEquidPart({
      withersHeight: params.withersHeight ?? REFERENCE.withersHeight,
      girth: params.girth ?? REFERENCE.girth,
      massKg: params.massKg ?? REFERENCE.mass,
      earLength: params.earLength ?? 0.24,
      saddleAttachment: params.saddleAttachment,
      headAttachment: params.headAttachment,
      drawing: params.drawing,
    });
  }
}
