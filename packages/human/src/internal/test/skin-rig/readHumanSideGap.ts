import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Check all triangles incident to two limbs, including their mixed faces at
 * the trunk and at a seam. Coordinates are in millimetres, left, up and forward.
 * A positive gap between the leftmost right corner and the rightmost left
 * corner separates the complete triangles. Otherwise test the overlapping
 * slab for strict piercings and coplanar overlap at this pose.
 */
export function readHumanSideGap(
  indices: Uint32Array,
  owners: Int32Array,
  left: number,
  right: number,
  coordinate: (vertex: number, axis: number) => number,
) {
  const sides: [number[], number[]] = [[], []];
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
    const x = owners[a]!, y = owners[b]!, z = owners[c]!;
    if (x === left || y === left || z === left) {
      sides[0].push(i);
      min = Math.min(min, coordinate(a, 0), coordinate(b, 0), coordinate(c, 0));
    }
    if (x === right || y === right || z === right) {
      sides[1].push(i);
      max = Math.max(max, coordinate(a, 0), coordinate(b, 0), coordinate(c, 0));
    }
  }
  if (!sides[0].length || !sides[1].length)
    throw new RangeError("Both limbs must have incident faces.");
  const gap = min - max;
  if (gap > 0) return { gap, pairs: 0 };
  function slab(faces: number[], side: number) {
    const positions: number[] = [], corners: number[] = [], offsets: number[] = [];
    const mesh: IAutoMovieMesh = { positions, indices: corners, normals: null, uvs: null, skin: null };
    for (const i of faces) {
      const a = coordinate(indices[i]!, 0);
      const b = coordinate(indices[i + 1]!, 0);
      const c = coordinate(indices[i + 2]!, 0);
      if (side === 0 ? Math.min(a, b, c) > max : Math.max(a, b, c) < min) continue;
      offsets.push(i);
      for (let j = i; j < i + 3; ++j) {
        const v = indices[j]!;
        corners.push(corners.length);
        for (let k = 0; k < 3; ++k) positions.push(coordinate(v, k) / 1000);
      }
    }
    return { mesh, offsets };
  }
  const a = slab(sides[0], 0);
  const b = slab(sides[1], 1);
  // A face with corners on both limbs stands on either side, and cannot cross itself.
  const hits = AutoMovieGeometryMeshCrossingQuery.prepare(b.mesh).measure(a.mesh, { allPairs: true })
    .filter(({ triangle, other }) => a.offsets[triangle] !== b.offsets[other]);
  const first = hits[0];
  return {
    gap, pairs: hits.length,
    first: first && { left: a.offsets[first.triangle], right: b.offsets[first.other], coplanar: first.coplanar },
  };
}
