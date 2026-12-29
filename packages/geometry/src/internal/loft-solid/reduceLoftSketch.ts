import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILoftFacing } from "./ILoftFacing";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { findLoftLandmarks } from "./findLoftLandmarks";
import { listOppositeLoftPoints } from "./listOppositeLoftPoints";
import { measureLoftFacing } from "./measureLoftFacing";
import { reduceCubicKnots } from "./reduceCubicKnots";

/**
 * Find the fewest sketches of a loft, and the fewest points round all of them,
 * whose cubics stay within a tolerance of the dropped ones.
 *
 * The curves are the ones `prepareLoftSolid` draws: over both tips into the
 * opposite side, or round a ring.
 */
export function reduceLoftSketch(sketch: ILoftSolidSketch, tolerance: number, options: {
  /** The second half of the sketches, or of every sketch, reflects the first. */
  readonly mirror?: "rows" | "points";
  /** Points round the sketches that stay. */
  readonly pinned?: readonly number[];
  /** Rise and fall of the radius that marks a landmark. Landmarks stay. */
  readonly prominence?: number;
  /** Further deviation of every point of every sketch, where nothing shows it. */
  readonly slack?: readonly (readonly number[])[];
} = {}): {
  /** Numbers of the sketches that stay. */
  rows: number[];
  /** Numbers of the points that stay round every sketch. */
  points: number[];
  /** The sketches that stay, with their points settled on the skin. */
  places: AutoMovieVector3Tuple[][];
} {
  if (!Number.isFinite(tolerance) || tolerance < 0)
    throw new RangeError(
      "A sketch reduction tolerance must be finite and nonnegative.",
    );
  const { rows, corners = [], start, end } = sketch;
  const { mirror, pinned = [], prominence = Infinity, slack } = options;
  const n: number = rows.length;
  const m: number = rows[0]!.length;
  const tips: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] | null = start && end
    ? [start, end]
    : null;
  const marks: { rows: number[]; points: number[] } = findLoftLandmarks(
    sketch,
    prominence,
  );

  // One closed line of values through all sketches. Over the tips it returns on the opposite side.
  const run = <T>(
    grid: readonly (readonly T[])[],
    across: readonly (readonly T[])[],
    ends: readonly [T, T] | null,
    j: number,
  ): T[] => {
    const side: T[] = grid.map((row) => row[j]!);
    return ends
      ? [ends[0], ...side, ends[1], ...across.map((row) => row[j]!).reverse()]
      : side;
  };
  const opposite: ReturnType<typeof listOppositeLoftPoints>[] = tips
    ? rows.map((row) => listOppositeLoftPoints(row, corners))
    : [];
  const oppositePlaces: AutoMovieVector3Tuple[][] = opposite.map((row) =>
    row.map(({ place }) => place),
  );
  const lines: AutoMovieVector3Tuple[][] = rows[0]!.map((_, j) =>
    run(rows, oppositePlaces, tips, j),
  );
  const facing: ILoftFacing[][] = measureLoftFacing(sketch)
    .map((row, r) => (slack ? row.map((entry, j) => ({ ...entry, slack: slack[r]![j]! })) : row));
  const oppositeFacing: ILoftFacing[][] = opposite.map((row, r) =>
    row.map(({ nearest }) => facing[r]![nearest]!),
  );
  // The sketch on the plane of a reflection stays.
  const sketches: number[][] = mirror === "rows"
    ? Array.from({ length: (n - 1) / 2 }, (_, r) => [r, n - 1 - r])
    : rows.map((_, r) => [r]);
  const along: ReturnType<typeof reduceCubicKnots> = reduceCubicKnots(lines, {
    // The tips keep their places, so no deviation is read there.
    facing: rows[0]!.map((_, j) => run(
      facing, oppositeFacing,
      tips && [facing[0]![j]!, facing[n - 1]![j]!], j,
    )),
    tolerance, own: false, minimum: tips ? 6 : 4, fixed: tips ? [0, n + 1] : [],
    // A curve over both tips passes every sketch twice.
    groups: sketches.filter((group) => !group.some((r) => marks.rows.includes(r)))
      .map((group) => (tips ? group.flatMap((r) => [r + 1, 2 * n + 1 - r]) : group)),
  });
  const before: number = tips ? 1 : 0;
  const kept: number[] = along.kept.map((i) => i - before).filter(
    (r) => r >= 0 && r < n,
  );
  const sparse: AutoMovieVector3Tuple[][] = kept.map((_, k) =>
    along.places.map((line) => line[k + before]!),
  );

  const held = (j: number): boolean => [corners, pinned, marks.points].some(
    (places) => places.includes(j),
  );
  const round: ReturnType<typeof reduceCubicKnots> = reduceCubicKnots(sparse, {
    facing: kept.map((r) => facing[r]!), tolerance, own: true, minimum: 4, corners,
    groups: (mirror === "points"
      ? Array.from({ length: Math.ceil(m / 2) - 1 }, (_, j) => [j + 1, m - 1 - j])
      : rows[0]!.map((_, j) => [j])).filter((group) => !group.some(held)),
  });
  return { rows: kept, points: round.kept, places: round.places };
}
