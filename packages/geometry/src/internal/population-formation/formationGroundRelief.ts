import type {
  IAutoMovieFormationGroundRelief,
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { prepareReadGroundHeight } from "../world-surface-height/prepareReadGroundHeight";

import { hasUniformGround } from "./hasUniformGround";

export function formationGroundRelief(
  formation: IAutoMovieFormationGroundRelief.IFormation,
  point: IAutoMovieGroundQueryPoint,
): number {
  const surfaces: readonly IAutoMovieWorldSurface[] | undefined =
    formation.ground;
  if (surfaces === undefined || surfaces.length === 0) return 0;
  if (point.below === undefined &&
      point.x === formation.anchor.x && point.z === formation.anchor.z)
    return 0;
  if (hasUniformGround(surfaces))
    return 0;
  const height = prepareReadGroundHeight(surfaces);
  const here: number | null = height(point);
  if (here === null) return 0;
  const datum: number | null = height(formation.anchor);
  return datum === null ? 0 : here - datum;
}
