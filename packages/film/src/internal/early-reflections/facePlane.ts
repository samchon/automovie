import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFacePlane } from "./IFacePlane";

const { create, cross, dot, length, mean, scale, subtract } = AutoMovieGeometryVector3;

/**
 * Lay a plane through an outline. Its normal is that of the area which the
 * outline encloses, so one corner a little off the plane hardly turns it.
 *
 * @returns Null for an outline without an area.
 */
export function facePlane(
  outline: readonly IAutoMovieVector3[],
): IFacePlane | null {
  if (outline.length < 3) return null;
  const middle: IAutoMovieVector3 = mean(outline);
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const [index, corner] of outline.entries()) {
    const turn: IAutoMovieVector3 = cross(
      subtract(corner, middle),
      subtract(outline[(index + 1) % outline.length]!, middle),
    );
    x += turn.x;
    y += turn.y;
    z += turn.z;
  }
  const area: number = length(create(x, y, z));
  // The products of a huge outline can overflow.
  if (area === 0 || area === Infinity) return null;
  const normal: IAutoMovieVector3 = scale(create(x, y, z), 1 / area);
  const [ax, ay, az]: number[] = [
    Math.abs(normal.x),
    Math.abs(normal.y),
    Math.abs(normal.z),
  ];
  return {
    normal,
    depth: (point): number => dot(subtract(point, middle), normal),
    flatten: ax! >= ay! && ax! >= az!
      ? (point): IAutoMovieVector2 => ({ x: point.y, y: point.z })
      : ay! >= az!
        ? (point): IAutoMovieVector2 => ({ x: point.x, y: point.z })
        : (point): IAutoMovieVector2 => ({ x: point.x, y: point.y }),
  };
}
