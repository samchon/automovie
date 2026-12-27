import { AutoMovieGeometrySortedSearchOperations } from "@automovie/geometry";
import type { IAutoMovieRigSiteOnLoose } from "@automovie/interface";

/**
 * Read the points of a cord on both sides of a way along it, by how near each is.
 *
 * A point that lies on the way carries it alone.
 *
 * @param ways The way of each point, nondecreasing from zero.
 * @param held The way to carry, from zero on.
 * @param length The length of a closed cord, behind whose last point the first one comes again. `null` for an
 *   open one, whose last point carries what lies behind it.
 */
export function pointsAtWay(
  ways: readonly number[],
  held: number,
  length: number | null,
): readonly IAutoMovieRigSiteOnLoose.IPoint[] {
  const next: number = AutoMovieGeometrySortedSearchOperations.searchSorted(ways, held, "right");
  const from: number = next - 1;
  const end: number | null = next < ways.length ? ways[next]! : length;
  if (end === null) return [{ index: from, weight: 1 }];
  const start: number = ways[from]!;
  const weight: number = (held - start) / (end - start);
  return [{ index: from, weight: 1 - weight }, { index: next % ways.length, weight }].filter(
    (one) => one.weight > 0,
  );
}
