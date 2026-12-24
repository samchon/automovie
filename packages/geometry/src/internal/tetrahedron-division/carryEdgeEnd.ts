import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nearestRotation } from "../rotation/nearestRotation";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IDivideCells } from "./IDivideCells";
import { weighTetrahedron } from "./weighTetrahedron";

/**
 * Carry a place that lies still in the axes of the matter from the begin of a step to its end.
 *
 * In the matter it goes with the cell around it. Beside it there is no cell, and it goes with the rigid movement that
 * fits all points best, each weighted by the fourth power of its nearness (moving least squares, Schaefer, McPhail and Warren 2006). So
 * matter that turns below an edge meets it as if the edge turned around the matter.
 */
export function carryEdgeEnd(
  { cells, before, after }: Pick<IDivideCells, "cells" | "before" | "after">,
  place: IAutoMovieVector3,
): IAutoMovieVector3 {
  const weights: Float64Array = new Float64Array(4);
  let deepest: number = -Infinity;
  const inside: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (let cell: number = 0; cell < cells.length; cell += 4) {
    if (!weighTetrahedron(before, cells, cell, place, weights)) continue;
    const deep: number = Math.min(
      weights[0]!,
      weights[1]!,
      weights[2]!,
      weights[3]!,
    );
    if (deep < -RIM || deep <= deepest) continue;
    deepest = deep;
    inside.x = 0;
    inside.y = 0;
    inside.z = 0;
    for (let k: number = 0; k < 4; ++k) {
      const at: number = 3 * cells[cell + k]!;
      inside.x += weights[k]! * after[at]!;
      inside.y += weights[k]! * after[at + 1]!;
      inside.z += weights[k]! * after[at + 2]!;
    }
  }
  if (deepest > -Infinity) return inside;

  // Metres are measured from the nearest point, so that the weights are of the order of 1 at any size.
  const used: readonly number[] = [...new Set(cells)].sort((a, b) => a - b);
  const square = (point: number): number =>
    (before[3 *
      point]! -
      place.x) ** 2 +
      (before[3 * point +
      1]! -
      place.y) ** 2 +
      (before[3 * point +
      2]! -
      place.z) ** 2;
  const nearest: number = used.reduce(
    (least, point) => Math.min(least, square(point)),
    Infinity,
  );
  // On a point itself no weight is finite, and the place goes with that point.
  const own: number | undefined = nearest === 0
    ? used.find((point) => square(point) === 0)
    : undefined;
  if (own !== undefined)
    return { x: after[3 * own]!, y: after[3 * own + 1]!, z: after[3 * own + 2]! };
  const share = (point: number): number => (nearest / square(point)) ** 2;
  const whole: number = used.reduce((sum, point) => sum + share(point), 0);
  const middle = (places: Float64Array): readonly [number, number, number] =>
    [0, 1, 2].map(
      (axis) => used.reduce((sum, point) => sum + share(point) * places[3 * point + axis]!, 0) / whole,
    ) as [number, number, number];
  const from: readonly [number, number, number] = middle(before), to: readonly [number, number, number] = middle(after);
  const moment: Float64Array = new Float64Array(9);
  for (const point of used)
    for (let row: number = 0; row < 3; ++row)
      for (let column: number = 0; column < 3; ++column)
        moment[3 * row +
          column]! +=
          share(point) * (after[3 * point +
          row]! -
          to[row]!) * (before[3 * point +
          column]! -
          from[column]!);
  const size: number = moment.reduce(
    (most, value) => Math.max(most, Math.abs(value)),
    0,
  );
  const turn: IAutoMovieQuaternion | null = size > 0
    ? nearestRotation(moment.map((value) => value / size))
    : null;
  const arm: IAutoMovieVector3 = {
    x: place.x - from[0],
    y: place.y - from[1],
    z: place.z - from[2],
  };
  const { x, y, z }: IAutoMovieVector3 = turn === null
    ? arm
    : rotateVector(turn, arm);
  return { x: to[0] + x, y: to[1] + y, z: to[2] + z };
}

/** Share of the size of the matter by which a place may lie beside a cell and still count as in it: rounding with four digits to spare. */
const RIM: number = 1e-12;
