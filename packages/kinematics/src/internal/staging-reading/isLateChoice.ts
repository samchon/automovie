import type { IAutoMovieStagingChoice } from "@automovie/interface";

/**
 * Whether a condition decides a choice, so that its answer has to wait for its moment.
 *
 * Without a seed the first group is taken, so a condition of a later one never counts when
 * the first has none.
 */
export function isLateChoice(
  { seed, groups }: IAutoMovieStagingChoice,
): boolean {
  return groups.some(
    ({ when }, group: number): boolean => when !== undefined && (seed !== undefined || group === 0),
  );
}
