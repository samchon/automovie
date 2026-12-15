import { IAutoMovieCameraAction } from "@automovie/interface";

import { AutoMovieCoreFramingHeightFraction } from "./AutoMovieCoreFramingHeightFraction";

/**
 * Every member of the closed camera framing union, for gating values that
 * arrive from authored JSON at runtime.
 *
 * Taken from the keys of {@link AutoMovieCoreFramingHeightFraction}, whose record type
 * requires exactly one entry per framing, so a framing added to the interface
 * union fails compilation there instead of being refused here.
 */
export const AutoMovieCoreCameraFramings: readonly IAutoMovieCameraAction["framing"][] =
  Object.keys(
    AutoMovieCoreFramingHeightFraction,
  ) as IAutoMovieCameraAction["framing"][];
