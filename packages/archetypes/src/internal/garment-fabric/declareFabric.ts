import type { IAutoMovieGarmentFabric } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentFabric } from "../../models/garment/AutoMovieArchetypeGarmentFabric";
import { FABRIC_PRESETS } from "./FABRIC_PRESETS";

export function declareFabric(
  { preset, ...fields }: AutoMovieArchetypeGarmentFabric.IParams,
): IAutoMovieGarmentFabric {
  return { ...FABRIC_PRESETS[preset], ...fields };
}
