import type { AutoMovieModelUnit } from "@automovie/interface";

import type { ScenicParadeBannerDimension } from "./ScenicParadeBannerDimension";

/** The unit of each of the banner's dimensions. */
export const SCENIC_PARADE_BANNER_UNITS: Readonly<
  Record<ScenicParadeBannerDimension, AutoMovieModelUnit>
> = {
  width: "m",
  panelHeight: "m",
  depth: "m",
  poleHeight: "m",
  poleDiameter: "m",
  mass: "kg",
};
