import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionSpacingWalker,
} from "@automovie/interface";

/**
 * State every member of a group as one who travels on foot from their place, in
 * member order.
 */
export function declareGroupWalker(
  ensemble: IAutoMovieMotionHumanEnsemble.IInput,
): readonly IAutoMovieMotionSpacingWalker[] {
  return Array.from(
    { length: ensemble.count },
    (_: unknown, index: number): IAutoMovieMotionSpacingWalker => ({
      subject: `${ensemble.id}.${index}`,
    }),
  );
}
