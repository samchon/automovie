import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { ScenicParadeBannerDimension } from "./ScenicParadeBannerDimension";

/**
 * Units paired with the banner's authorable dimensions for draw provenance.
 */
export const SCENIC_PARADE_BANNER_UNITS: Readonly<Record<ScenicParadeBannerDimension, AutoMovieArchetypeDrawSession.Unit>> = {
  width: "m",
  panelHeight: "m",
  depth: "m",
  poleHeight: "m",
  poleDiameter: "m",
  mass: "kg",
};
