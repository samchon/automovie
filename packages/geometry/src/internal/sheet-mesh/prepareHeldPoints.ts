import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";
import type { ILaidSheetPiece } from "./ILaidSheetPiece";
import type { ILaidSheetSurface } from "./ILaidSheetSurface";
import { coordinateReach } from "./coordinateReach";
import { flatOf } from "./flatOf";
import { prepareTouchedPoints } from "./prepareTouchedPoints";
import { touchedPoints } from "./touchedPoints";

/** Hold queries on one finished mesh, after all row insertions and clamps. */
export function prepareHeldPoints(
  { points, pieces }: ILaidSheetSurface,
  repeated: boolean,
) {
  const bent = pieces.length > 1;
  let reach: number | undefined;
  const readers = repeated
    ? new Map<ILaidSheetPiece, ReturnType<typeof prepareTouchedPoints>>()
    : undefined;
  return { held, touch };

  function touch(
    piece: ILaidSheetPiece,
    shape: readonly IAutoMovieVector3[],
    rounding: number,
  ): ReadonlySet<number> {
    if (!readers) return touchedPoints(points, piece, shape, bent, rounding);
    let read = readers.get(piece);
    if (!read) {
      read = prepareTouchedPoints(points, piece, bent, repeated);
      readers.set(piece, read);
    }
    return read(shape, rounding);
  }

  function held(shape: readonly IAutoMovieVector3[]): readonly number[] {
    reach ??= coordinateReach(points);
    const rounding = nestedCoordinateRounding(Math.max(reach, coordinateReach(shape)));
    const indices = new Set<number>();
    for (const piece of pieces)
      for (const index of touch(piece, shape, rounding)) indices.add(index);
    if (indices.size === 0 && pieces.length > 0)
      for (const corner of shape) {
        const { form }: ILaidSheetPiece = pieces[0]!;
        const target = bent ? corner : flatOf(form, corner);
        let best = 0;
        let least = Infinity;
        for (let i = 0; i < points.length; ++i) {
          const point = points[i]!;
          const gap = AutoMovieGeometryVector3.distance(bent ? point : flatOf(form, point), target);
          if (gap >= least) continue;
          least = gap;
          best = i;
          if (gap === 0) break;
        }
        indices.add(best);
      }
    return [...indices].sort((a: number, b: number): number => a - b);
  }
}
