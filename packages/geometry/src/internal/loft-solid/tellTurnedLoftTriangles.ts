import type { ILoftMesh } from "./ILoftMesh";

/** Test every emitted triangle against the sum of its three normals, in the returned frame. */
export function tellTurnedLoftTriangles(
  indices: Uint32Array, positions: Float64Array, normals: Float64Array,
): ILoftMesh["turned"] {
  let count = 0;
  let at: ILoftMesh["turned"]["at"] = null;
  for (let f = 0; f < indices.length; f += 3) {
    const a = 3 * indices[f]!;
    const b = 3 * indices[f + 1]!;
    const c = 3 * indices[f + 2]!;
    const ux = positions[b]! - positions[a]!;
    const uy = positions[b + 1]! - positions[a + 1]!;
    const uz = positions[b + 2]! - positions[a + 2]!;
    const vx = positions[c]! - positions[a]!;
    const vy = positions[c + 1]! - positions[a + 1]!;
    const vz = positions[c + 2]! - positions[a + 2]!;
    const facing = (uy * vz -
      uz * vy) * (normals[a]! +
      normals[b]! +
      normals[c]!)
      + (uz * vx -
        ux * vz) * (normals[a +
        1]! +
        normals[b +
        1]! +
        normals[c +
        1]!)
      + (ux * vy -
        uy * vx) * (normals[a +
        2]! +
        normals[b +
        2]! +
        normals[c +
        2]!);
    if (facing > 0) continue;
    ++count;
    at ??= [positions[a]!, positions[a + 1]!, positions[a + 2]!];
  }
  return { count, at };
}
