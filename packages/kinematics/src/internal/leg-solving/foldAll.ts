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
  { passes, staging: { staging: { tolerance } }, demand, replay }: Pick<ITimed, "passes" | "staging" | "demand" | "replay">,
  pieces: readonly IAutoMovieResolvedPieces[],
  corrections: readonly IAutoMovieResolvedPieces[],
  finished?: ReadonlySet<IAutoMovieResolvedPieces>,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  // Only sections restored verbatim can bypass folding. A piece straddling
  // the cut must keep its full cubic, including the extrema before the cut.
  const skip = finished !== undefined && finished.size > 0;
  let sum: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = {
    success: true,
    value: skip ? pieces.filter((piece) => !finished.has(piece)) : pieces,
  };
  for (
    let rest: readonly IAutoMovieResolvedPieces[] = corrections;
    sum.success && rest.length > 0;
  ) {
    const now: IAutoMovieResolvedPieces[] = [];
    const later: IAutoMovieResolvedPieces[] = [];
    const current = new Map<number, IAutoMovieResolvedPieces[]>();
    for (const one of rest) {
      let same = current.get(one.body);
      if (same === undefined) current.set(one.body, same = []);
      if (same.some((other) => meetsCorrection(one, other))) later.push(one);
      else {
        same.push(one);
        now.push(one);
      }
    }
    sum =
      passes.foldMotion({ pieces: sum.value, corrections: now, demand: demand ?? null, tolerance, ...(replay && { replay }) });
    rest = later;
  }
  if (!skip || !sum.success) return sum;
  const folded = sum.value;
  let index = 0;
  return { success: true, value: pieces.map((piece) => finished.has(piece) ? piece : folded[index++]!) };
}
