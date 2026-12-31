import { AutoMovieGeometrySkinOffsetOperations } from "@automovie/geometry";
import type { IAutoMovieMeshSkinCorrectives, IAutoMovieResolvedBone } from "@automovie/interface";

/**
 * Prepare a lightweight onset predicate for a skin's corrective folds.
 *
 * Returns a function that checks whether any fold bends past its `from` onset
 * in a given pose without building fold graphs or allocating offset buffers.
 * Callers can skip `prepareSkinOffsets` initialization and evaluation whenever
 * no fold is active.
 */
export function prepareHumanFoldActivity(
  correctives: IAutoMovieMeshSkinCorrectives | undefined,
  rest: readonly IAutoMovieResolvedBone[],
): (posed: readonly IAutoMovieResolvedBone[]) => boolean {
  if (!correctives || correctives.folds.length === 0 || correctives.moved.length === 0)
    return (): boolean => false;
  // Leave an invalid rest frame to the full solver so its original
  // error still belongs to the requested skin operation.
  const names = new Set(rest.map(({ bone }) => bone));
  for (const { swings } of correctives.folds)
    for (const { bone, parent } of swings)
      if (!names.has(bone) || !names.has(parent)) return () => true;
  const gains = new Float64Array(correctives.folds.length);
  const read = AutoMovieGeometrySkinOffsetOperations.prepareSkinFoldGains(correctives.folds, rest);
  return (posed) => read(posed, gains) !== 0;
}
