import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector as V } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ILoftFrame } from "./ILoftFrame";

/**
 * The places of a part that repeats evenly round an axis, the first as drawn. A
 * turn follows the right hand round the direction.
 */
export function turnAboutAxis(
  axis: { readonly point: AutoMovieVector3Tuple; readonly direction: AutoMovieVector3Tuple }, count: number,
): ILoftFrame[] {
  if (!Number.isSafeInteger(count) || count < 1)
    throw new RangeError("An axis turn count must be a positive integer.");
  const d: AutoMovieVector3Tuple | null = V.unit(axis.direction);
  if (!d) throw new RangeError("An axis needs a direction with a length.");
  return Array.from({ length: count }, (_, k): ILoftFrame => {
    const angle: number = 2 * Math.PI * k / count;
    const turn = (v: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
      V.rotate(v, d, angle);
    return {
      axes: [turn([1, 0, 0]), turn([0, 1, 0]), turn([0, 0, 1])],
      origin: V.sub(axis.point, turn(axis.point)),
    };
  });
}
