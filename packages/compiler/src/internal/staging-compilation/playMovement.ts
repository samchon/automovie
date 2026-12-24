import type { IAutoMovieResolvedPieces, IAutoMovieStagingResult } from "@automovie/interface";

import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { carryRoots } from "./carryRoots";
import { foldAll } from "./foldAll";
import { keepHolders } from "./keepHolders";
import { keepRanges } from "./keepRanges";

/**
 * Put what is stated and what was solved together as it is played.
 *
 * The joints come first, because a held thing hangs on those of its holder. Then each
 * root gets its place and its own correction, and last the places at a change of holder
 * are made one.
 */
export function playMovement(
  timed: ITimed,
  movement: Omit<IMovement, "pieces">,
): IAutoMovieStagingResult<IMovement> {
  const { passes, staging } = timed;
  const { tolerance } = staging.staging;
  const joints: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = foldAll(
    passes,
    movement.stated,
    movement.corrections.filter((one) => one.place === null),
    tolerance,
  );
  if (!joints.success) return joints;
  const carried: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = carryRoots(
    timed,
    keepRanges(timed, joints.value),
    movement.led,
  );
  if (!carried.success) return carried;
  const roots: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = foldAll(
    passes,
    carried.value,
    movement.corrections.filter((one) => one.place !== null),
    tolerance,
  );
  if (!roots.success) return roots;
  const kept: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = keepHolders(timed, roots.value);
  return kept.success ? { success: true, value: { ...movement, pieces: kept.value } } : kept;
}
