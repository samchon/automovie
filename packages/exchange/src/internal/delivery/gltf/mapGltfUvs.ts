import type { IGltfUvMap } from "./IGltfUvMap";

/** Applies one map to every coordinate pair. */
export function mapGltfUvs(
  uvs: ArrayLike<number>,
  map: IGltfUvMap,
): Float64Array {
  const mapped: Float64Array = new Float64Array(uvs.length);
  for (let i: number = 0; i < uvs.length; i += 2) {
    const u: number = uvs[i]!;
    const v: number = uvs[i + 1]!;
    mapped[i] = map.uu * u + map.uv * v + map.u0;
    mapped[i + 1] = map.vu * u + map.vv * v + map.v0;
  }
  return mapped;
}
