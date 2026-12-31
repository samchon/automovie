import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { searchSorted } from "../sorted-search/searchSorted";
import type { ILoftFacing } from "./ILoftFacing";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { findLoftLandmarks } from "./findLoftLandmarks";
import { holdsLoftPoints } from "./holdsLoftPoints";
import { listOppositeLoftPoints } from "./listOppositeLoftPoints";
import { measureLoftFacing } from "./measureLoftFacing";
import { prepareLoftCurves } from "./prepareLoftCurves";
import { reduceCubicKnots } from "./reduceCubicKnots";

/** Shares of the tolerance that the passes try in turn, before the sketch stays whole. */
const SHARES: readonly number[] = [1, 1 / 2, 1 / 4, 1 / 8];

/** Rounding of a distance over the greatest coordinate. */
const ROUNDING: number = 1e-12;

interface IReduced {
  /** Numbers of the sketches that stay. */
  rows: number[];
  /** Numbers of the points that stay round every sketch. */
  points: number[];
  /** The sketches that stay, with their points settled on the skin. */
  places: AutoMovieVector3Tuple[][];
}

/**
 * Drop sketches of a loft, and then points round all of them, while the cubics
 * through the others stay within a tolerance of the dropped ones.
 *
 * Each of the two passes has the whole tolerance. The second one reads only the
 * sketches that the first one kept, and moves their points again. So the loft through the result
 * is measured at every point of the original. It has to pass each within twice the tolerance and its slack.
 * Where it does not, both passes run again with less, and at last nothing is dropped.
 *
 * The curves of the passes run on over the turns of a line. The sketches and points of a turn stay,
 * so the measured loft turns there as the original does.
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
} = {}): IReduced {
  if (tolerance < 0)
    throw new RangeError("A sketch reduction tolerance must be nonnegative.");
  const { rows, corners = [], turns = [], start, end } = sketch;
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
  // With an odd number the middle sketch lies on the plane of the reflection and stays.
  const sketches: number[][] = mirror === "rows"
    ? Array.from({ length: Math.floor(n / 2) }, (_, r) => [r, n - 1 - r])
    : rows.map((_, r) => [r]);
  const stays = (r: number): boolean => marks.rows.includes(r) || turns.some(({ row }) => row === r);
  const held = (j: number): boolean => [corners, pinned, marks.points, ...turns.map(({ points }) => points)].some(
    (places) => places.includes(j),
  );
  const before: number = tips ? 1 : 0;

  const reduce = (limit: number): IReduced => {
    const along: ReturnType<typeof reduceCubicKnots> = reduceCubicKnots(lines, {
      // The tips keep their places, so no deviation is read there.
      facing: rows[0]!.map((_, j) => run(
        facing, oppositeFacing,
        tips && [facing[0]![j]!, facing[n - 1]![j]!], j,
      )),
      tolerance: limit, own: false, minimum: tips ? 6 : 4, fixed: tips ? [0, n + 1] : [],
      // A curve over both tips passes every sketch twice.
      groups: sketches.filter((group) => !group.some(stays))
        .map((group) => (tips ? group.flatMap((r) => [r + 1, 2 * n + 1 - r]) : group)),
    });
    const kept: number[] = along.kept.map((i) => i - before).filter(
      (r) => r >= 0 && r < n,
    );
    const sparse: AutoMovieVector3Tuple[][] = kept.map((_, k) =>
      along.places.map((line) => line[k + before]!),
    );
    const round: ReturnType<typeof reduceCubicKnots> = reduceCubicKnots(sparse, {
      facing: kept.map((r) => facing[r]!), tolerance: limit, own: true, minimum: 4, corners,
      groups: (mirror === "points"
        ? Array.from({ length: Math.ceil(m / 2) - 1 }, (_, j) => [j + 1, m - 1 - j])
        : rows[0]!.map((_, j) => [j])).filter((group) => !group.some(held)),
    });
    return { rows: kept, points: round.kept, places: round.places };
  };
  if (tolerance === Infinity) return reduce(tolerance);

  // The loft through what stays is asked at the chords of the original, from which its closest place is not far.
  const { spill, stations, phases } = prepareLoftCurves(sketch);
  const clock: readonly number[] = tips ? stations.slice(spill, spill + n + 2) : stations;
  const extent: number = [...rows.flat(), ...(tips ?? [])]
    .reduce((most, place) => Math.max(most, Math.abs(place[0]), Math.abs(place[1]), Math.abs(place[2])), 0);
  const holds = ({ rows: kept, points, places }: IReduced): boolean => {
    const along: number[] = tips
      ? placeAmong([0, ...kept.map((r) => r + 1), n + 1], clock, n + 2).slice(1, n + 1).map((place) => place - 1)
      : placeAmong(kept, clock, n);
    const round: number[] = placeAmong(points, phases, m);
    return holdsLoftPoints({
      detail: sketch.detail,
      rows: places,
      corners: corners.map((j) => points.indexOf(j)),
      turns: turns.map((turn) => ({ row: kept.indexOf(turn.row), points: turn.points.map((j) => points.indexOf(j)) })),
      ...(tips && { start: tips[0], end: tips[1] }),
    }, rows.flatMap((row, r) => row.map((at, j) => ({
      at,
      limit: 2 * (tolerance + (slack?.[r]![j] ?? 0)) + ROUNDING * extent,
      station: along[r]!,
      column: round[j]!,
    }))));
  };
  for (const share of SHARES) {
    const reduced: IReduced = reduce(share * tolerance);
    if (holds(reduced)) return reduced;
  }
  return {
    rows: rows.map((_, r) => r),
    points: rows[0]!.map((_, j) => j),
    places: rows.map((row) => row.map(([x, y, z]): AutoMovieVector3Tuple => [x, y, z])),
  };
}

/**
 * Place every number of a line among those that stay, by the way between them.
 *
 * @param clock Way up to each number. Where the first number does not stay the line closes, and
 *   the clock has one entry more, for the way once round.
 */
function placeAmong(kept: readonly number[], clock: readonly number[], count: number): number[] {
  const time = (i: number): number =>
    i < 0 ? clock[i + count]! - clock[count]! : i < count ? clock[i]! : clock[i - count]! + clock[count]!;
  return Array.from({ length: count }, (_, i) => {
    const k: number = searchSorted(kept, i, "right") - 1;
    if (kept[k] === i) return k;
    const from: number = k < 0 ? kept.at(-1)! - count : kept[k]!;
    const next: number = kept[k + 1] ?? kept[0]! + count;
    const way: number = time(next) - time(from);
    return (k < 0 ? kept.length - 1 : k) + (way > 0 ? (time(i) - time(from)) / way : 0);
  });
}
