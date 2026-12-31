import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEquid } from "../support/AutoMovieArchetypeEquid";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
import { declareEquidPart } from "./declareEquidPart";

const DONKEY_REFERENCE = {
  body: HORSE_BODY,
  withersHeight: 1.1262,
  girth: 1.212,
  mass: 151.4,
  saddleBehind: 0.45,
} as const;

export function declareDonkeyPart(params: AutoMovieArchetypeEquid.IPartParams = {}): IAutoMoviePartAssembly {
  return declareEquidPart({ ...params, earLength: params?.earLength ?? 0.28 }, DONKEY_REFERENCE);
}
