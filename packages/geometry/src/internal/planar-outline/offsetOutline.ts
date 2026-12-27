import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Move every edge of an outline to its left by one distance, and join neighbours
 * where their lines meet.
 *
 * Left is counter-clockwise from the direction of travel, so a counter-clockwise
 * ring shrinks. An edge that shrinks to nothing on the way leaves the outline and
 * its neighbours meet, so a rounded corner tighter than the distance comes out
 * sharp. An open run keeps its first and its last edge and ends square to them.
 *
 * Returns null where the ring closes up, or where an open run's end edge shrinks
 * to nothing. Two far parts of an outline may still cross, which the caller's
 * check of the resulting region finds.
 *
 * The removals are the edge events of the straight skeleton.
 */
export function offsetOutline(
  points: readonly IAutoMovieVector2[], distance: number, open: boolean,
): IAutoMovieVector2[] | null {
  const edges: IEdge[] = [];
  for (const [i, at] of points.entries()) {
    if (open && i === points.length - 1) break;
    const to: IAutoMovieVector2 = points[(i + 1) % points.length]!;
    const length: number = hypotBinary64(to.x - at.x, to.y - at.y);
    if (length > 0)
      edges.push({ at, to, along: { x: (to.x - at.x) / length, y: (to.y - at.y) / length } });
  }
  while (edges.length > (open ? 0 : 2)) {
    const corners: (ICorner | null)[] = edges.map(
      (edge: IEdge, i: number): ICorner | null =>
        open && i === 0
          ? { from: points[0]!, rate: left(edge) }
          : meet(edges[(i || edges.length) - 1]!, edge),
    );
    if (open) corners.push({ from: points.at(-1)!, rate: left(edges.at(-1)!) });
    // The edge that vanishes first within the distance.
    let first: number = -1;
    let least: number = distance;
    for (const [i, { along }] of edges.entries()) {
      const a: ICorner | null = corners[i]!;
      const b: ICorner | null = corners[(i + 1) % corners.length]!;
      if (a === null || b === null) return null;
      const length: number = (b.from.x -
        a.from.x) * along.x +
        (b.from.y -
        a.from.y) * along.y;
      const rate: number = (b.rate.x -
        a.rate.x) * along.x +
        (b.rate.y -
        a.rate.y) * along.y;
      if (length + rate * least > 0) continue;
      first = i;
      least = rate < 0 ? -length / rate : 0;
    }
    if (first < 0) return corners.map((
      corner: ICorner | null,
    ): IAutoMovieVector2 =>
      ({ x: corner!.from.x + corner!.rate.x * distance, y: corner!.from.y + corner!.rate.y * distance }));
    if (open && (first === 0 || first === edges.length - 1)) return null;
    edges.splice(first, 1);
  }
  return null;
}

/** A straight edge of an outline: its two ends and its direction. */
interface IEdge {
  readonly at: IAutoMovieVector2;
  readonly to: IAutoMovieVector2;
  readonly along: IAutoMovieVector2;
}

/** Where an edge's end lies at offset zero, and how it moves per metre of offset. */
interface ICorner {
  readonly from: IAutoMovieVector2;
  readonly rate: IAutoMovieVector2;
}

function left({ along }: IEdge): IAutoMovieVector2 {
  return { x: -along.y, y: along.x };
}

/** Where two edges' lines meet at every offset, or null where they run against each other. */
function meet(before: IEdge, after: IEdge): ICorner | null {
  const cosine: number = before.along.x * after.along.x +
    before.along.y * after.along.y;
  const sine: number = before.along.x * after.along.y -
    before.along.y * after.along.x;
  if (1 + cosine <= weldDistance(1)) return null;
  // The tangent of half the turn, by which the corner falls behind the edge's own shift.
  const lean: number = sine / (1 + cosine);
  const { x, y }: IAutoMovieVector2 = left(before);
  const rate: IAutoMovieVector2 = {
    x: x - lean * before.along.x,
    y: y - lean * before.along.y,
  };
  // Neighbours from the start share a corner, and edges in one line meet anywhere on it.
  const [wide, high]: readonly [number, number] = [
    after.to.x - after.at.x,
    after.to.y - after.at.y,
  ];
  const reach: number = Math.max(
    ...[before.at, before.to, after.at, after.to].flatMap((point) => [Math.abs(point.x), Math.abs(point.y)]),
  );
  if (
    before.to === after.at ||
    Math.abs(sine) * Math.sqrt(wide * wide + high * high) <= weldDistance(reach)
  )
    return { from: after.at, rate };
  const gap: IAutoMovieVector2 = {
    x: after.at.x - before.at.x,
    y: after.at.y - before.at.y,
  };
  const run: number = (gap.x * after.along.y - gap.y * after.along.x) / sine;
  return {
    from: {
      x: before.at.x + run * before.along.x,
      y: before.at.y + run * before.along.y,
    },
    rate,
  };
}
