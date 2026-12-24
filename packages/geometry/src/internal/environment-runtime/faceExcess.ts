import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";

/** How far a point of a wall's plane lies outside of the wall's face; 0 inside. */
export function faceExcess(
  face: readonly IAutoMovieVector2[],
  point: IAutoMovieVector2,
): number {
  if (pointInPlanarRing(point, face)) return 0;
  return face.reduce((least: number, a, i): number => {
    const b: IAutoMovieVector2 = face[(i + 1) % face.length]!;
    const [x, y] = [b.x - a.x, b.y - a.y];
    const squared: number = x * x + y * y;
    const share: number = squared
      ? Math.max(
          0,
          Math.min(1, ((point.x - a.x) * x + (point.y - a.y) * y) / squared),
        )
      : 0;
    return Math.min(
      least,
      hypotBinary64(point.x - a.x - share * x, point.y - a.y - share * y),
    );
  }, Infinity);
}
