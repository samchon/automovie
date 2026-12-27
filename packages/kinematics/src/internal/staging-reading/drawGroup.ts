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
  let total = weights.reduce((sum, weight) => sum + weight, 0);
  // Keep ordinary seeded draws bit for bit. Rescale before the draw can overflow or
  // lose its fraction in the subnormal range.
  let scale: number = 1;
  if (total === Infinity || total < 2.2250738585072014e-308) {
    scale = weights.reduce((largest, weight) => Math.max(largest, weight), 0);
    total = weights.reduce((sum, weight) => sum + weight / scale, 0);
  }
  let left: number = AutoMovieGeometryRandom.createRandom(seed).float(0) *
    total;
  for (const [index, weight] of weights.entries()) {
    left -= weight / scale;
    if (left < 0) return groups[index]!;
  }
  return groups[groups.length - 1]!;
}
