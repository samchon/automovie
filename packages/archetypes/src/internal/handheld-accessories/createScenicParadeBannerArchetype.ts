import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicParadeBanner } from "../../models/props/equipment/AutoMovieArchetypeScenicParadeBanner";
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
  const { location, id, sheet, ...fixed } = params;
  return declareScenicParadeBanner(
    {
      family: "scenicParadeBanner",
      units: SCENIC_PARADE_BANNER_UNITS,
      seed,
      fixed,
      limits: {
        width: {
          required: true,
          minimum: "poleDiameter",
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "The poles must be separate.",
        },
        panelHeight: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured panel height.",
        },
        depth: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Panel thickness.",
        },
        poleHeight: {
          required: true,
          minimum: "panelHeight",
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Bare grip below the panel.",
        },
        poleDiameter: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured pole diameter.",
        },
        mass: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "Complete two-pole banner.",
        },
      },
    },
    { location, id, sheet },
  );
}
