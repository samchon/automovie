import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

/**
 * List what one movement misses by more than another one of the same staging did.
 *
 * Both are compared cell by cell and in whole tolerances, as their scores are. So rounding, and a
 * difference that nobody counts, make nothing worse.
 *
 * @param before What the check of the other movement has answered, at the same seconds.
 * @param after What the check of this one has.
 */
export function worsenedMisses(
  before: IAnswers,
  after: IAnswers,
): readonly IMiss[] {
  return (["requirements", "supports", "clearances"] as const).flatMap((kind) =>
    after[kind].flatMap((answer, index): readonly IMiss[] => {
      const known: AutoMovieKinematicsBaseChecking.IAnswer | undefined = before[kind][index];
      if (known === answer) return [];
      return answer.violations.filter(({ cells: { first, weights } }) =>
        weights.some((weight, cell) => {
          // A cell is allowed to miss by its tolerance.
          let most: number = 1;
          for (const { cells } of known?.violations ?? [])
            most = Math.max(most, Math.ceil(cells.weights[first + cell - cells.first] ?? 0));
          return Math.ceil(weight) > most;
        }),
      );
    }),
  );
}
type IAnswers = AutoMovieKinematicsBaseChecking.IAnswers;

type IMiss = AutoMovieKinematicsBaseChecking.IMiss;
