import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { HORSE_BODY } from "../../../internal/quadruped-anatomy/HORSE_BODY";
import { createEquidArchetype } from "../../../internal/tack/createEquidArchetype";
import type { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import { declareEquidPart } from "../../../internal/animal-parts/declareEquidPart";

/** A horse of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypeHorse {
  export const ARCHETYPE = "horse";
  /** Coarse staging rig. Select it explicitly when individual anatomy is unnecessary. */
  export const BODY: AutoMovieArchetypeEquid.IBody["body"] = HORSE_BODY;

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
    withersHeight: 1.72,
    girth: 2.04,
    mass: 640,
    saddleBehind: 0.45,
  } as const;

  /** What an author may state of a horse that is one part. */
  export type IPartParams = AutoMovieArchetypeEquid.IPartParams;

  /**
   * Declare a horse as one part, as `AutoMovieArchetypeEquid.part` does, at the sizes of
   * {@link REFERENCE} where its author states none.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareEquidPart(params, REFERENCE);
  }
}
