import type { IAutoMovieResolvedPieces, IAutoMovieStagingResult } from "@automovie/interface";

import type { IAddedLayer } from "./IAddedLayer";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { carryRoots } from "./carryRoots";
import { foldAll } from "./foldAll";
import { keepHolders } from "./keepHolders";
import { keepRanges } from "./keepRanges";
import { layAdded } from "./layAdded";
import { overlayAdded } from "./overlayAdded";

/**
 * Put what is stated and what was solved together as it is played.
 *
 * The joints come first, because a held thing hangs on those of its holder. Then each
 * root gets its place and its own correction, and last the places at a change of holder
 * are made one.
 *
 * It is the one place that lays the additions, between what is stated and what was solved. So who
 * writes a new stated curve has to know of none.
 */
export function playMovement(
  timed: ITimed,
  movement: Omit<IMovement, "pieces">,
): IAutoMovieStagingResult<IMovement> {
  const { passes, staging } = timed;
  const { tolerance } = staging.staging;
  const added: IAddedLayer = layAdded(timed, movement.stated, movement.added);
  const joints: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = foldAll(
    passes,
    overlayAdded(movement.stated, added),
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
  const kept: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = keepHolders(timed, roots.value, movement.led);
  return kept.success ? { success: true, value: { ...movement, added, pieces: kept.value } } : kept;
}
