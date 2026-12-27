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

  /** Parameters for the pure declarative horse part template. */
  export type IPartParams = AutoMovieArchetypeEquid.IPartParams;

  /** Declare a pure composable horse part assembly with warmblood reference defaults. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareEquidPart({
      withersHeight: params.withersHeight ?? REFERENCE.withersHeight,
      girth: params.girth ?? REFERENCE.girth,
      massKg: params.massKg ?? REFERENCE.mass,
      earLength: params.earLength,
      saddleAttachment: params.saddleAttachment,
      headAttachment: params.headAttachment,
      neckAttachment: params.neckAttachment,
      drawing: params.drawing,
    });
  }
}
