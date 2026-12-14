import type {
  IAutoMovieBlendCrossJet,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { solidRibbonFromJet } from "./solidRibbonFromJet";

export function solidRibbonOf(
  surface: IAutoMovieSolidSurface,
  u: number,
  v: number,
  du: number,
  dv: number,
  a: number,
): IAutoMovieResult<IAutoMovieBlendCrossJet, IAutoMovieGeometryError, null> {
  const sampled = surface.jet(u, v);
  return sampled.success
    ? { success: true, value: solidRibbonFromJet(sampled.value, du, dv, a) }
    : sampled;
}
