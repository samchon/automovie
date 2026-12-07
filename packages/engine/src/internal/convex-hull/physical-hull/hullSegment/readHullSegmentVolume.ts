import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read six times a tetrahedron's signed volume.
 *
 * @param p The first vertex.
 * @param q The second vertex.
 * @param r The third vertex.
 * @param s The fourth vertex.
 * @returns `(q − p) · ((r − p) × (s − p))`.
 */
export function readHullSegmentVolume(
  p: IAutoMovieVector3,
  q: IAutoMovieVector3,
  r: IAutoMovieVector3,
  s: IAutoMovieVector3,
): number {
  const qpx: number = q.x - p.x;
  const qpy: number = q.y - p.y;
  const qpz: number = q.z - p.z;
  const rpx: number = r.x - p.x;
  const rpy: number = r.y - p.y;
  const rpz: number = r.z - p.z;
  const spx: number = s.x - p.x;
  const spy: number = s.y - p.y;
  const spz: number = s.z - p.z;
  return (
    qpx * (rpy * spz - rpz * spy) +
    qpy * (rpz * spx - rpx * spz) +
    qpz * (rpx * spy - rpy * spx)
  );
}
