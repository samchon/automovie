import type { IAutoMovieVector3 } from "@automovie/interface";

import { add } from "../vectors/vector3/add";
import { addScaled } from "../vectors/vector3/addScaled";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { ICellCutPlanes } from "./ICellCutPlanes";

/**
 * Lay the flat surface that an edge sweeps from one place to another, with its bounds.
 *
 * The surface holds the edge at the end and the greater one of the ways of both ends. The edge may turn about a place of
 * its own, and then its two parts go opposite ways over one surface.
 *
 * @param from Both ends at the begin, in the axes in which the matter lies at the end.
 * @param still Metres below which a way is rounding.
 * @returns `null` where the edge sweeps no area: it has no length, or goes along itself or not at all.
 */
export function layCellCutPlanes(
  from: readonly [IAutoMovieVector3, IAutoMovieVector3], to: readonly [IAutoMovieVector3, IAutoMovieVector3], still: number,
): ICellCutPlanes | null {
  const along: IAutoMovieVector3 = subtract(to[1], to[0]);
  const long: number = length(along);
  if (long <= still) return null;
  const line: IAutoMovieVector3 = scale(along, 1 / long);
  const across = (end: 0 | 1): IAutoMovieVector3 => {
    const way: IAutoMovieVector3 = subtract(to[end], from[end]);
    return addScaled(way, line, -dot(way, line));
  };
  const [one, other]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
    across(0),
    across(1),
  ];
  const way: IAutoMovieVector3 = length(one) >= length(other) ? one : other;
  const far: number = length(way);
  if (far <= still) return null;
  const forth: IAutoMovieVector3 = scale(way, 1 / far);
  // The same side is up whichever end is named first and whichever way the edge goes.
  const square: IAutoMovieVector3 = cross(line, forth);
  const { x, y, z }: IAutoMovieVector3 = square;
  const [ax, ay, az]: readonly [number, number, number] = [
    Math.abs(x),
    Math.abs(y),
    Math.abs(z),
  ];
  const up: IAutoMovieVector3 = (ax >= ay && ax >= az ? x : ay >= az ? y : z) < 0
    ? scale(square, -1)
    : square;

  const begun: IAutoMovieVector3 = cross(up, subtract(from[1], from[0]));
  const wide: number = length(begun);
  const back: IAutoMovieVector3 = wide > still
    ? scale(begun, (dot(begun, forth) < 0 ? -1 : 1) / wide)
    : forth;
  const middle: IAutoMovieVector3 = scale(
    add(add(from[0], from[1]), add(to[0], to[1])),
    1 / 4,
  );
  // The way around the area turns to one side at each corner, except at one that points inward. Where the edge turns about a
  // place of its own, two corners turn to each side, and none does.
  const ring: readonly IAutoMovieVector3[] = [from[0], from[1], to[1], to[0]];
  const turns: readonly number[] = ring.map((corner, k) =>
    dot(
      up,
      cross(
        subtract(corner, ring[(k + 3) % 4]!),
        subtract(ring[(k + 1) % 4]!, corner),
      ),
    ),
  );
  const sense: number = turns.filter((turn) => turn > 0).length === 1
    ? 1
    : turns.filter((turn) => turn < 0).length === 1
      ? -1
      : 0;
  const corner: number = turns.some((turn) => Math.abs(turn) <= still * still)
    ? -1
    : turns.findIndex((turn) => turn * sense > 0);
  const inward: ICellCutPlanes.IInward | null = corner < 0
    ? null
    : { edge: corner < 2 ? 2 : 1, way: corner === 0 || corner === 3 ? 3 : 4 };
  const beside = (end: 0 | 1): Float64Array => {
    // The way that ends in such a corner goes on into the area. Beside the way itself lies the other end of the other edge.
    const within: IAutoMovieVector3 = inward === null || inward.way !== end + 3
      ? middle
      : inward.edge === 1
        ? from[1 - end]!
        : to[1 - end]!;
    const course: IAutoMovieVector3 = cross(up, subtract(to[end], from[end]));
    const size: number = length(course);
    const normal: IAutoMovieVector3 = size > still
      ? scale(course, 1 / size)
      : line;
    return plane(
      dot(normal, subtract(within, to[end])) < 0 ? scale(normal, -1) : normal,
      to[end],
    );
  };
  return {
    surface: plane(up, to[0]),
    end: plane(forth, to[0]),
    begin: plane(back, from[0]),
    sides: [beside(0), beside(1)],
    inward,
  };
}

function plane(
  normal: IAutoMovieVector3,
  through: IAutoMovieVector3,
): Float64Array {
  return Float64Array.of(normal.x, normal.y, normal.z, dot(normal, through));
}
