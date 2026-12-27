import type { IAutoMovieGarmentFabric } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentFabric as F } from "../../models/garment/AutoMovieArchetypeGarmentFabric";
import { FABRIC_PRESETS } from "./FABRIC_PRESETS";

export function declareFabric(
  { preset, ...fields }: F.IParams,
): IAutoMovieGarmentFabric {
  return { ...FABRIC_PRESETS[preset], ...fields };
}
