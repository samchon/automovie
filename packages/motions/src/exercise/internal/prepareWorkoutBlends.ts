import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { prepareExerciseKeyBlend } from "./prepareExerciseKeyBlend";

/*
 * Prepare one key interpolation per distinct endpoint pair in a workout.
 * Repetitions retain their own spans and clock; repeated authored key pairs
 * share only their ordered joint union and endpoint values.
 * Parameter spans: Ordered intervals whose endpoint keys stay unchanged.
 * Returns: The same ordered interval readers, each yielding fresh key output.
 */
export function prepareWorkoutBlends(
  spans: readonly IPair[],
): ReturnType<typeof prepareExerciseKeyBlend>[] {
  return spans.map(
    (span: IPair): ReturnType<typeof prepareExerciseKeyBlend> =>
      prepareExerciseKeyBlend(span.a, span.b),
  );
}

/*
 * One existing workout interval's immutable authored endpoint keys.
 */
interface IPair {
  /*
   * The interval's starting key.
   */
  a: IAutoMovieMotionHumanExerciseKey.IKey;

  /*
   * The interval's destination key.
   */
  b: IAutoMovieMotionHumanExerciseKey.IKey;
}
