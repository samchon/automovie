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
  // The body is convex, so each face's signed distance is affine along a 1D
  // bone segment. Filter faces once in O(B * F) using a conservative binary64
  // rounding margin: drop only faces certifiably satisfied at both ends, mark
  // a bar outside only if a face is certifiably violated at both ends, and
  // evaluate the remaining boundary/grazing faces with the exact point test.
  const barStatus: Int8Array = new Int8Array(barCount);
  const barActiveFaces: (Int32Array | null)[] = new Array<Int32Array | null>(barCount).fill(
    null,
  );
  const activeScratch: number[] = [];
  for (let b: number = 0; b < barCount; ++b) {
    const [from, to] = bars[b]!;
    const fx: number = from.x, fy: number = from.y, fz: number = from.z;
    const tx: number = to.x, ty: number = to.y, tz: number = to.z;
    const maxAbsX: number = Math.max(Math.abs(fx), Math.abs(tx));
    const maxAbsY: number = Math.max(Math.abs(fy), Math.abs(ty));
    const maxAbsZ: number = Math.max(Math.abs(fz), Math.abs(tz));
    activeScratch.length = 0;
    let outside: boolean = false;
    for (let f: number = 0; f < faceCount; ++f) {
      const { normal, offset } = faces[f]!;
      const nx: number = normal.x, ny: number = normal.y, nz: number = normal.z;
      const limit: number = offset + tolerance;
      const scale: number =
        Math.abs(nx) * maxAbsX +
        Math.abs(ny) * maxAbsY +
        Math.abs(nz) * maxAbsZ +
        Math.abs(limit);
      const eps: number = 64 * Number.EPSILON * Math.max(1, scale);
      const a: number = nx * fx + ny * fy + nz * fz - limit;
      const bVal: number = nx * tx + ny * ty + nz * tz - limit;
      if (a < -eps && bVal < -eps) continue;
      if (a > eps && bVal > eps) {
        outside = true;
        break;
      }
      activeScratch.push(f);
    }
    if (outside) {
      barStatus[b] = -1;
    } else if (activeScratch.length === 0) {
      barStatus[b] = 1;
    } else {
      barStatus[b] = 0;
      barActiveFaces[b] = Int32Array.from(activeScratch);
    }
  }

  const { weights, blind }: IBoneHeat = boneHeat({
    vertices,
    triangles,
    bones: bars.map((bar) => [bar]),
    tolerance,
    sees: (_, point, bone) => {
      const status: number = barStatus[bone]!;
      if (status === 1) return true;
      if (status === -1) return false;
      const active: Int32Array = barActiveFaces[bone]!;
      const px: number = point.x, py: number = point.y, pz: number = point.z;
      for (let i: number = 0; i < active.length; ++i) {
        const { normal, offset } = faces[active[i]!]!;
        if (normal.x * px + normal.y * py + normal.z * pz > offset + tolerance)
          return false;
      }
      return true;
    },
  });
  if (blind.length)
    throw new RangeError("No bone of the cover is visible from its surface");
  return weights;
}
