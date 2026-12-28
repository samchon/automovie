import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Find how far the farthest point of segments and triangles is from the nearest of some
 * convex parts.
 *
 * Over a cell the distance from one part is greatest at a corner. So the least of these
 * greatest distances is a bound for the whole cell. Where that bound is above what a
 * corner misses in truth, the cell is halved across its longest edge. With one part both
 * are the same number, and nothing is halved.
 *
 * @param cells The corners of each segment or triangle.
 * @param known A distance that is missed in any case, metres.
 * @param fine Metres by which the measured answer may be too great. It is never too small.
 * @param breach When only proving cover, a witnessed miss beyond this distance
 *   needs only an upper bound. Quantitative pose solves omit it.
 */
export function farthestMiss(
  cells: readonly (readonly IAutoMovieVector3[])[],
  parts: readonly ((point: IAutoMovieVector3) => number)[],
  known: number,
  fine: number,
  breach: number = Infinity,
): number {
  const open: (readonly ICorner[])[] = cells.map((corners) =>
    corners.map(read),
  );
  let most: number = known;
  let bound: number = known;
  for (
    let cell: readonly ICorner[] | undefined = open.pop();
    cell !== undefined;
    cell = open.pop()
  ) {
    const corners: readonly ICorner[] = cell;
    for (const { misses } of corners)
      most =
      Math.max(most, Math.min(...misses));
    const over: number = parts.reduce(
      (least, _, part) =>
        Math.min(
          least,
          corners.reduce(
            (greatest, { misses }) => Math.max(greatest, misses[part]!),
            0,
          ),
        ),
      Infinity,
    );
    if (most > breach || over <= most + fine) bound = Math.max(bound, over);
    else {
      const halves = halve(corners);
      if (halves === null) bound = Math.max(bound, over);
      else open.push(...halves);
    }
  }
  return Math.max(most, bound);

  function read(point: IAutoMovieVector3): ICorner {
    return { point, misses: parts.map((part) => part(point)) };
  }

  function halve(
    corners: readonly ICorner[],
  ): readonly (readonly ICorner[])[] | null {
    let [first, second]: readonly [number, number] = [0, 1];
    for (let a: number = 0; a < corners.length; ++a)
      for (let b: number = a + 1; b < corners.length; ++b)
        if (span(a, b) > span(first, second)) [first, second] = [a, b];
    const middle: ICorner = read(
      AutoMovieGeometryVector3.scale(
        AutoMovieGeometryVector3.add(
          corners[first]!.point,
          corners[second]!.point,
        ),
        1 / 2,
      ),
    );
    // Adjacent floating-point coordinates may have no representable midpoint.
    for (const index of [first, second]) {
      const { x, y, z } = corners[index]!.point;
      if (middle.point.x === x && middle.point.y === y && middle.point.z === z)
        return null;
    }
    return [first, second].map((end) =>
      corners.map((corner, index) => (index === end ? middle : corner)),
    );

    function span(a: number, b: number): number {
      return AutoMovieGeometryVector3.distance(
        corners[a]!.point,
        corners[b]!.point,
      );
    }
  }
}

/** A corner with its distance from each part. */
interface ICorner {
  readonly point: IAutoMovieVector3;
  readonly misses: readonly number[];
}
