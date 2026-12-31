import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareEquidPart } from "../animal-parts/declareEquidPart";
import type { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
const REFERENCE = { body: HORSE_BODY, withersHeight: 1.72, girth: 2.04, mass: 640, saddleBehind: 0.45 } as const;
export namespace AutoMovieArchetypeHorse {
  export type IPartParams = AutoMovieArchetypeEquid.IPartParams;
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareEquidPart(params, REFERENCE); }
}
