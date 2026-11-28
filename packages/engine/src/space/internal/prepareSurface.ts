import {
  type IAutoMoviePreparedSurface,
  IAutoMovieSurface,
} from "@automovie/interface";

import { surfaceFootprint } from "./surfaceFootprint";

/*
 * Prepare one borrowed surface and its actual outer-and-hole footprint.
 */
export function prepareSurface(
  surface: IAutoMovieSurface,
): IAutoMoviePreparedSurface {
  return {
    surface,
    footprint: surfaceFootprint(surface),
  };
}
