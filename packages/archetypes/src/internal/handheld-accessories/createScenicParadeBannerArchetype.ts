import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeScenicParadeBanner } from "../../models/props/equipment/AutoMovieArchetypeScenicParadeBanner";
import { SCENIC_PARADE_BANNER_BANDS } from "./SCENIC_PARADE_BANNER_BANDS";
import { SCENIC_PARADE_BANNER_UNITS } from "./SCENIC_PARADE_BANNER_UNITS";
import type { ScenicParadeBannerAffordance } from "./ScenicParadeBannerAffordance";
import type { ScenicParadeBannerDimension } from "./ScenicParadeBannerDimension";
import { declareScenicParadeBanner } from "./declareScenicParadeBanner";

/** Draw and compile a parade banner for two carriers. */
export function createScenicParadeBannerArchetype(
  params: AutoMovieArchetypeScenicParadeBanner.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  ScenicParadeBannerAffordance,
  ScenicParadeBannerDimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<ScenicParadeBannerDimension>({
      family: "scenicParadeBanner",
      units: SCENIC_PARADE_BANNER_UNITS,
      seed,
      fixed: params,
      bands: SCENIC_PARADE_BANNER_BANDS,
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareScenicParadeBanner(dimensions.value, params.id),
  );
}
