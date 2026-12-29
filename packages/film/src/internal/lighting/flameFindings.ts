import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieFilmView,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { resolveShotFlames } from "./resolveShotFlames";

export function flameFindings(
  cues: NonNullable<IBinding["shot"]["flames"]>,
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
  lighting: IAutoMovieFilmView["lighting"],
  duration: number,
): IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] {
  return [...resolveShotFlames(cues, draws, [], lighting, duration).errors];
}
