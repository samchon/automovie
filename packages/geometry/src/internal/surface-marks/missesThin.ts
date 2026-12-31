import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { addScaled } from "../vectors/vector3/addScaled";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { IThinWidth } from "./IThinWidth";

/**
 * Tell whether a thin solid can lie at a triangle and fall between its corners.
 *
 * A triangle in the plane of a sheet shows the other widths of it alone. Across that plane a sheet is as wide as
 * its thickness over the sine between both normals, so a leaning one needs no finer edges than an upright one.
 *
 * @param length Longest edge of the triangle, metres.
 */
export function missesThin(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  length: number,
  { middle, along, round, half, size, reach }: IThinWidth,
): boolean {
  if (length <= size) return false;
  const face: IAutoMovieVector3 = cross(subtract(b, a), subtract(c, a));
  const area: number = lengthOf(face);
  // A triangle without an area shows nothing.
  if (area === 0) return false;
  const normal: IAutoMovieVector3 = scale(face, 1 / area);
  if (!round && length * lengthOf(cross(normal, along)) <= size) return false;

  // The solid counts where the line along the normal meets it, so the nearest place on that line decides.
  const off: IAutoMovieVector3 = across(subtract({
    x: a.x / 3 + b.x / 3 + c.x / 3,
    y: a.y / 3 + b.y / 3 + c.y / 3,
    z: a.z / 3 + b.z / 3 + c.z / 3,
  }, middle));
  const step: IAutoMovieVector3 = across(normal);
  const square: number = dot(step, step);
  const nearest: number = square > 0
    ? Math.max(-reach, Math.min(reach, -dot(off, step) / square))
    : 0;
  // The triangle lies within its longest edge of its middle. One box stands for places up to an edge apart.
  return lengthOf(addScaled(off, step, nearest)) <= half + length + 2 * size;

  /** The part of a way that leads out of the solid across its thin width. */
  function across(way: IAutoMovieVector3): IAutoMovieVector3 {
    const part: number = dot(way, along);
    return round ? addScaled(way, along, -part) : scale(along, part);
  }
}

function lengthOf({ x, y, z }: IAutoMovieVector3): number {
  return hypotBinary64(x, y, z);
}
