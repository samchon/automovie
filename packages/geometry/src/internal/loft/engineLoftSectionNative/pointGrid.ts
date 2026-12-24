import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import * as AutoMovieGeometryLoftSectionNativeOperations from "../../../operations/AutoMovieGeometryLoftSectionNativeOperations";

const point = AutoMovieGeometryLoftSectionNativeOperations.point;

/** Bound only grids with exact axes and no interior Hermite inversions. */
export function pointGrid(
  inputs: IAutoMovieLoftViewRead.IValues,
  count: number,
): IAutoMovieResult<IAutoMovieLoftSectionNative.IPointGrid, IAutoMovieGeometryError, null> {
  let bounds: AutoMovieVector2Tuple | null = null;
  const reader: ReturnType<typeof point> = point(inputs, (
    curve: IAutoMovieViewConic.ICurve,
  ): void => {
    // Powers of two preserve the axis phases exactly. Leave room for rounding
    // in 2πk/count and subtraction of the quarter origin at interior samples.
    if (
      !Number.isInteger(count) || count < 4 || count > 0x40000000 || (count & (count - 1)) !== 0
    )
      return;
    const gap: number = (2 * Math.PI) / count - 16 * Number.EPSILON;
    let u: number = 0;
    let v: number = 0;
    for (const [i, arc] of curve.quarters.entries()) {
      if ((arc.start?.angle ?? 0) >= gap || (arc.end?.angle ?? 0) >= gap)
        return;
      // The conic ray is a positive rational combination of the endpoints
      // and their box corner. Keep extreme scales on the checked reader.
      const [a, b] = arc.extents;
      if (a < Number.EPSILON || b < Number.EPSILON ||
            a > 1 / Number.EPSILON || b > 1 / Number.EPSILON ||
            arc.shoulder < Number.EPSILON) return;
      if (i % 2 === 0) u = Math.max(u, a);
      else v = Math.max(v, a);
    }
    const outward: number = 1 + 32 * Number.EPSILON;
    bounds = [u * outward, v * outward];
  });
  if (!reader.success) return reader;
  return { ...reader, value: { point: reader.value, bounds } };
}
