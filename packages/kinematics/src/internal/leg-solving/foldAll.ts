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
  // A deferred correction still precedes every later one it overlaps.
  // Assign each pair once, including chains that span several folds.
  const folds: IAutoMovieResolvedPieces[][] = [];
  const earlier = new Map<number, { piece: IAutoMovieResolvedPieces; fold: number }[]>();
  for (const piece of corrections) {
    let same = earlier.get(piece.body);
    if (same === undefined) earlier.set(piece.body, same = []);
    let fold = 0;
    for (const prior of same)
      if (prior.fold >= fold && meetsCorrection(piece, prior.piece))
        fold = prior.fold + 1;
    same.push({ piece, fold });
    (folds[fold] ??= []).push(piece);
  }
  for (const now of folds) {
    if (!sum.success) return sum;
    sum =
      passes.foldMotion({ pieces: sum.value, corrections: now, demand: demand ?? null, tolerance, ...(replay && { replay }) });
  }
  if (!skip || !sum.success) return sum;
  const folded = sum.value;
  let index = 0;
  return {
    success: true,
    value: pieces.map((piece) => finished.has(piece) ? piece : folded[index++]!),
  };
}
