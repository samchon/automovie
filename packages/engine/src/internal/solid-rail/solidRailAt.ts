import type {
  IAutoMovieSolidAtlas,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidRail,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { solidRailExplain } from "./solidRailExplain";

export function solidRailAt(
  part: IAutoMovieSolidSurface,
  host: IAutoMovieSolidAtlas,
  curve: IAutoMovieSolidIntersection.IPoint,
  keep: IAutoMovieSolidRail.Keep,
  partWidth: IAutoMovieSolidRail.IAtPartWidth,
  hostWidth: number,
  mode: IAutoMovieSolidRail.Mode = "station",
  toward?: IAutoMovieSolidRail.IToward,
  lean: number = 1,
  projectLeanAtRail: boolean = false,
): IAutoMovieSolidRail.IRail | null {
  return solidRailExplain(
    part,
    host,
    curve,
    keep,
    partWidth,
    hostWidth,
    mode,
    toward,
    lean,
    projectLeanAtRail,
  ).rail;
}
