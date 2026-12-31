import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHelicopter } from "../../../templates/vehicles/AutoMovieArchetypeHelicopter";
import { declareHelicopterPart } from "./declareHelicopterPart";
import { HELICOPTER_CONSTANTS } from "./HELICOPTER_CONSTANTS";

export function declareHelicopter(params: AutoMovieArchetypeHelicopter.IPartParams = {}): IAutoMoviePartAssembly {
  return declareHelicopterPart(HELICOPTER_CONSTANTS, params);
}
