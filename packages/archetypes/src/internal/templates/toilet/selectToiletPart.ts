import type { AutoMovieArchetypeToilet } from "../../../templates/architecture/AutoMovieArchetypeToilet";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareToiletPart } from "./declareToiletPart";
import { TOILET_BANDS } from "./TOILET_BANDS";

export function selectToiletPart(params?: AutoMovieArchetypeToilet.IPartParams): IAutoMoviePartAssembly {
  return declareToiletPart(TOILET_BANDS, params);
}
