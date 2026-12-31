import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { COASTER_CAR_CONSTANTS } from "./COASTER_CAR_CONSTANTS";
import { declareCoasterCarPart } from "./declareCoasterCarPart";
import type { ICoasterCarPartInput } from "./ICoasterCarPartInput";

export function declareCoasterCar(params: ICoasterCarPartInput = {}): IAutoMoviePartAssembly {
  return declareCoasterCarPart(COASTER_CAR_CONSTANTS, params);
}
