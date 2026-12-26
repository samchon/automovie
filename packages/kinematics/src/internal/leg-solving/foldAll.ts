import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { meetsCorrection } from "../least-work/meetsCorrection";
import type { ITimed } from "./ITimed";

/**
 * Lay corrections on a movement, also such as change one number at one time.
 *
 * One fold takes corrections of a body that follow each other or move unlike joints. One that meets
 * an earlier one is laid on by a fold behind it.
 */
export function foldAll(
  { passes, staging: { staging: { tolerance } }, demand }: Pick<ITimed, "passes" | "staging" | "demand">,
  pieces: readonly IAutoMovieResolvedPieces[],
  corrections: readonly IAutoMovieResolvedPieces[],
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  let sum: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = {
    success: true,
    value: pieces,
  };
  for (
    let rest: readonly IAutoMovieResolvedPieces[] = corrections;
    sum.success && rest.length > 0;
  ) {
    const now: IAutoMovieResolvedPieces[] = [];
    const later: IAutoMovieResolvedPieces[] = [];
    for (const one of rest)
      (now.some((other) => meetsCorrection(one, other)) ? later : now).push(one);
    sum =
      passes.foldMotion({ pieces: sum.value, corrections: now, demand: demand ?? null, tolerance });
    rest = later;
  }
  return sum;
}
