import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * One clip by a prepared hull reader.
 */
export function clipPhysicalStanceSupportOn(
  hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[],
  polygon: readonly IAutoMovieVector3[],
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3[] {
  function side(q: IAutoMovieVector3): number {
    return (q.x - point.x) * normal.x + (q.z - point.z) * normal.z;
  }
  const kept: IAutoMovieVector3[] = [];
  polygon.forEach((a: IAutoMovieVector3, i: number): void => {
    const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
    const sa: number = side(a);
    const sb: number = side(b);
    if (sa >= 0) kept.push({ ...a });
    if (sa >= 0 !== sb >= 0) {
      const t: number = sa / (sa - sb);
      kept.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y,
        z: a.z + (b.z - a.z) * t,
      });
    }
  });
  return hullOf(kept);
}
