import type { AutoMovieArchetypeShower } from "../../../templates/architecture/AutoMovieArchetypeShower";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareShowerPart } from "./declareShowerPart";
import { SHOWER_BANDS } from "./SHOWER_BANDS";

export function selectShowerPart(params?: AutoMovieArchetypeShower.IPartParams): IAutoMoviePartAssembly {
  return declareShowerPart(SHOWER_BANDS, params);
}
