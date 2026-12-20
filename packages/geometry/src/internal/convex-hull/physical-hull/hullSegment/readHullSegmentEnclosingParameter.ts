import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHullSegmentVertex } from "./IHullSegmentVertex";
import { readHullSegmentVolume } from "./readHullSegmentVolume";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Read the segment parameter of the origin inside a difference tetrahedron.
 *
 * Mixes the vertices' segment ends by signed sub-volumes.
 *
 * @param simplex The tetrahedron's four vertices.
 * @returns The parameter clamped to `[0, 1]`, or `null` for a flat
 * tetrahedron.
 */
export function readHullSegmentEnclosingParameter(
  simplex: readonly IHullSegmentVertex[],
): number | null {
  const p: IAutoMovieVector3 = simplex[0]!.w;
  const q: IAutoMovieVector3 = simplex[1]!.w;
  const r: IAutoMovieVector3 = simplex[2]!.w;
  const s: IAutoMovieVector3 = simplex[3]!.w;
  const total: number = readHullSegmentVolume(p, q, r, s);
  if (total === 0) return null;
  const sum: number =
    (readHullSegmentVolume(ORIGIN, q, r, s) / total) * simplex[0]!.end +
    (readHullSegmentVolume(p, ORIGIN, r, s) / total) * simplex[1]!.end +
    (readHullSegmentVolume(p, q, ORIGIN, s) / total) * simplex[2]!.end +
    (readHullSegmentVolume(p, q, r, ORIGIN) / total) * simplex[3]!.end;
  return Math.min(1, Math.max(0, sum));
}
