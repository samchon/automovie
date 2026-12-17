import type * as THREE from "three";

/**
 * Map each drawn copy through its morph region and UV seam to the original
 * prepared vertex. Like BufferGeometry.toNonIndexed, follow the index map in
 * draw order. Keep Render's own map intact for contacts and morph updates.
 * A contact geometry borrowing the same index map reuses the same binding.
 */
export function prepareHumanDrawSource(
  original?: ArrayLike<number>,
): (geometry: THREE.BufferGeometry) => unknown {
  if (original === undefined)
    return (geometry) => geometry.userData.automovieSourceVertices;
  const rows = Int32Array.from(original);
  for (let i = 0; i < rows.length; ++i)
    if (rows[i]! < 0 || rows[i] !== original[i])
      throw new Error("Invalid appearance vertex");
  const mapped = new WeakMap<Int32Array, Int32Array>();
  return (geometry) => {
    const source: unknown = geometry.userData.automovieSourceVertices;
    if (source === undefined) return rows;
    if (!(source instanceof
      Int32Array))
      throw new Error("Invalid render region");
    const cached = mapped.get(source);
    if (cached !== undefined) return cached;
    const result = source.map((index) => {
      const vertex = rows[index];
      if (vertex === undefined) throw new Error("Missing appearance vertex");
      return vertex;
    });
    mapped.set(source, result);
    return result;
  };
}
