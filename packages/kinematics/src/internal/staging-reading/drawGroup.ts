import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingChoice,
} from "@automovie/interface";

/**
 * Choose one of the groups that can be taken: the first, or with a seed one by weight.
 *
 * @param groups Numbers of the groups that can be taken, in the order of the choice.
 * @returns The number of the group, -1 when none can be taken.
 */
export function drawGroup(
  choice: IAutoMovieStagingChoice,
  { path, passes }: IAutoMovieStagingAddress,
  groups: readonly number[],
): number {
  if (choice.seed === undefined || groups.length === 0) return groups[0] ?? -1;
  const seed: string = AutoMovieGeometryRandom.deriveSeed(
    String(choice.seed),
    ...path,
    ...passes.map(String),
  );
  const weights: readonly number[] = groups.map(
    (group: number): number => choice.groups[group]!.weight ?? 1,
  );
  let left: number = AutoMovieGeometryRandom.createRandom(seed).float(0) *
    weights.reduce((
    sum: number,
    weight: number,
  ): number => sum + weight, 0);
  for (const [index, weight] of weights.entries()) {
    left -= weight;
    if (left < 0) return groups[index]!;
  }
  return groups[groups.length - 1]!;
}
