import {
  type IAutoMovieFootprint,
  type IAutoMovieFootprintRing,
  IAutoMovieSurface,
} from "@automovie/interface";

import { footprintRing } from "./footprintRing";

/*
 * Project a surface's outer ring and optional holes into one footprint record.
 */
export function surfaceFootprint(
  surface: IAutoMovieSurface,
): IAutoMovieFootprint {
  return {
    outer: footprintRing(surface.polygon),
    holes: (surface.holes ?? []).map(
      (hole: IAutoMovieSurface["polygon"]): IAutoMovieFootprintRing =>
        footprintRing(hole),
    ),
  };
}
