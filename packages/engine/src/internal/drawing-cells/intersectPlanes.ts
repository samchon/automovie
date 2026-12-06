import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IUnitPlane } from "./IUnitPlane";
import { SINGULAR_DETERMINANT } from "./SINGULAR_DETERMINANT";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { scale as scaleVector3 } from "../vectors/vector3/scale";

/*
 * The one point three planes share, or `null` when two are parallel.
 */
export function intersectPlanes(
  first: IUnitPlane,
  second: IUnitPlane,
  third: IUnitPlane,
): IAutoMovieVector3 | null {
  const cross23: IAutoMovieVector3 = crossVector3(
    second.normal,
    third.normal,
  );
  const determinant: number = dotVector3(first.normal, cross23);
  if (Math.abs(determinant) <= SINGULAR_DETERMINANT) return null;
  const cross31: IAutoMovieVector3 = crossVector3(
    third.normal,
    first.normal,
  );
  const cross12: IAutoMovieVector3 = crossVector3(
    first.normal,
    second.normal,
  );
  return scaleVector3(
    addVector3(
      addVector3(
        scaleVector3(cross23, first.offset),
        scaleVector3(cross31, second.offset),
      ),
      scaleVector3(cross12, third.offset),
    ),
    1 / determinant,
  );
}
