import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareEquidPart } from "../animal-parts/declareEquidPart";
import type { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
const REFERENCE = { body: HORSE_BODY, withersHeight: 1.2954, girth: 1.6256, mass: 327.5, saddleBehind: 0.45 } as const;
export namespace AutoMovieArchetypePony {
  export type IPartParams = AutoMovieArchetypeEquid.IPartParams;
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareEquidPart(params, REFERENCE); }
}
