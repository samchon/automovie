import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicParadeBanner } from "../../models/props/equipment/AutoMovieArchetypeScenicParadeBanner";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { SCENIC_PARADE_BANNER_UNITS } from "./SCENIC_PARADE_BANNER_UNITS";
import type { ScenicParadeBannerAffordance } from "./ScenicParadeBannerAffordance";
import type { ScenicParadeBannerDimension } from "./ScenicParadeBannerDimension";
import { declareScenicParadeBanner } from "./declareScenicParadeBanner";

/** Declare a parade banner for two carriers. */
export function createScenicParadeBannerArchetype(
  params: AutoMovieArchetypeScenicParadeBanner.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  ScenicParadeBannerAffordance,
  ScenicParadeBannerDimension
> {
  const { location, id, sheet, colors, ...fixed } = params;
  return declareScenicParadeBanner(
    {
      family: "scenicParadeBanner",
      units: SCENIC_PARADE_BANNER_UNITS,
      seed,
      fixed,
      limits: {
        width: {
          ...authoredLimit("m", "The poles must be separate."),
          minimum: "poleDiameter",
        },
        panelHeight: authoredLimit("m", "Measured panel height."),
        depth: authoredLimit("m", "Panel thickness."),
        poleHeight: {
          ...authoredLimit("m", "Bare grip below the panel."),
          minimum: "panelHeight",
        },
        poleDiameter: authoredLimit("m", "Measured pole diameter."),
        mass: authoredLimit("kg", "Complete two-pole banner."),
      },
    },
    { location, id, sheet, colors },
  );
}
