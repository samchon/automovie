import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { DONKEY_ARCHETYPE } from "../../../internal/quadruped-anatomy/DONKEY_ARCHETYPE";
import { HORSE_BODY } from "../../../internal/quadruped-anatomy/HORSE_BODY";
import { AutoMovieArchetypeEquid } from "../equid/AutoMovieArchetypeEquid";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareEquidPart } from "../../../internal/animal-parts/declareEquidPart";

/** A donkey of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypeDonkey {
  export const ARCHETYPE = DONKEY_ARCHETYPE;
  export type IParams = AutoMovieArchetypeEquid.IParams;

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
    withersHeight: 1.1262,
    girth: 1.212,
    mass: 151.4,
    saddleBehind: 0.45,
  } as const;

  /** Parameters for the pure declarative donkey part template. */
  export interface IPartParams {
    readonly withersHeight?: PartMeasure;
    readonly girth?: PartMeasure;
    readonly massKg?: number;
    readonly earLength?: PartMeasure;
    readonly saddleAttachment?: IAutoMoviePart | IAutoMoviePartUse;
    readonly headAttachment?: IAutoMoviePart | IAutoMoviePartUse;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable donkey part assembly over the shared equid rig. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareEquidPart({
      withersHeight: params.withersHeight ?? REFERENCE.withersHeight,
      girth: params.girth ?? REFERENCE.girth,
      massKg: params.massKg ?? REFERENCE.mass,
      earLength: params.earLength ?? 0.28,
      saddleAttachment: params.saddleAttachment,
      headAttachment: params.headAttachment,
      drawing: params.drawing,
    });
  }
}
