import type { IAutoMovieGarmentFabric } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentFabric } from "../../../primitives/garment/AutoMovieArchetypeGarmentFabric";
import { FABRIC_PRESETS } from "./FABRIC_PRESETS";

/** Merge a published preset with caller overrides. */
export function declareFabric({
  preset,
  ...fields
}: AutoMovieArchetypeGarmentFabric.IParams): IAutoMovieGarmentFabric {
  return { ...FABRIC_PRESETS[preset], ...fields };
}
