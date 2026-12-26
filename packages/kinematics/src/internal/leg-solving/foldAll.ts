import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ITimed } from "./ITimed";

/**
 * Lay corrections on a movement, also such as run at one time on unlike joints.
 *
 * One fold takes corrections of a body that follow each other. Those of two limbs overlap
 * and share no number, so they are laid on one after the other and their order changes
 * nothing.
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
      (now.some((other) => overlap(one, other)) ? later : now).push(one);
    sum =
      passes.foldMotion({ pieces: sum.value, corrections: now, demand: demand ?? null, tolerance });
    rest = later;
  }
  return sum;
}

function overlap(
  a: IAutoMovieResolvedPieces,
  b: IAutoMovieResolvedPieces,
): boolean {
  return a.body === b.body &&
    a.interval.start < b.interval.end &&
    b.interval.start < a.interval.end;
}
