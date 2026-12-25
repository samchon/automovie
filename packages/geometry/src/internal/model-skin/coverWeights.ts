import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBoneHeat } from "./IBoneHeat";
import { boneHeat } from "./boneHeat";

/**
 * How far each vertex of a convex cover follows each bone, by {@link boneHeat}.
 *
 * @param hull The convex cover.
 * @param triangles Its faces as triples of `hull.vertices`.
 * @param bars Both ends of each bone.
 * @returns For each bone, the weight at each vertex. They add up to one.
 */
export function coverWeights(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  triangles: readonly number[],
  bars: readonly [IAutoMovieVector3, IAutoMovieVector3][],
): readonly Float64Array[] {
  const { vertices, faces, tolerance } = hull;
  const barCount: number = bars.length;
  const faceCount: number = faces.length;
  // The body is convex, so each 1D bone segment clips against the hull's
  // half-spaces once in O(B * F) to yield an O(1) interior interval [t0, t1].
  // Boundary-band queries fall back to the exact face test.
  const barStatus: Int8Array = new Int8Array(barCount);
  const barT0: Float64Array = new Float64Array(barCount);
  const barT1: Float64Array = new Float64Array(barCount);
  for (let b: number = 0; b < barCount; ++b) {
    const [from, to] = bars[b]!;
    const fx: number = from.x, fy: number = from.y, fz: number = from.z;
    const tx: number = to.x, ty: number = to.y, tz: number = to.z;
    const dx: number = tx - fx, dy: number = ty - fy, dz: number = tz - fz;
    let fromInside: boolean = true;
    let toInside: boolean = true;
    let t0: number = 0;
    let t1: number = 1;
    let empty: boolean = false;
    for (let f: number = 0; f < faceCount; ++f) {
      const { normal, offset } = faces[f]!;
      const limit: number = offset + tolerance;
      const a: number = normal.x * fx + normal.y * fy + normal.z * fz - limit;
      const bVal: number = normal.x * tx + normal.y * ty + normal.z * tz - limit;
      if (a > 0) fromInside = false;
      if (bVal > 0) toInside = false;
      const slope: number = normal.x * dx + normal.y * dy + normal.z * dz;
      if (slope === 0) {
        if (a > 0) {
          empty = true;
          break;
        }
      } else if (slope > 0) {
        const hit: number = -a / slope;
        if (hit < t1) t1 = hit;
      } else {
        const hit: number = -a / slope;
        if (hit > t0) t0 = hit;
      }
    }
    if (fromInside && toInside) {
      barStatus[b] = 1;
    } else if (empty || t0 > t1 + 1e-12) {
      barStatus[b] = -1;
    } else {
      barStatus[b] = 0;
      barT0[b] = t0;
      barT1[b] = t1;
    }
  }

  function insideExact(point: IAutoMovieVector3): boolean {
    const px: number = point.x, py: number = point.y, pz: number = point.z;
    for (let f: number = 0; f < faceCount; ++f) {
      const { normal, offset } = faces[f]!;
      if (normal.x * px + normal.y * py + normal.z * pz > offset + tolerance)
        return false;
    }
    return true;
  }

  const { weights, blind }: IBoneHeat = boneHeat({
    vertices,
    triangles,
    bones: bars.map((bar) => [bar]),
    tolerance,
    sees: (_, point, bone, _bar, share) => {
      const status: number = barStatus[bone]!;
      if (status === 1) return true;
      if (status === -1) return false;
      const lo: number = barT0[bone]!;
      const hi: number = barT1[bone]!;
      if (share > lo + 1e-9 && share < hi - 1e-9) return true;
      if (share < lo - 1e-9 || share > hi + 1e-9) return false;
      return insideExact(point);
    },
  });
  if (blind.length)
    throw new RangeError("No bone of the cover is visible from its surface");
  return weights;
}
