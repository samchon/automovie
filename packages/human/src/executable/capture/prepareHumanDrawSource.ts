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
  // A contact copy may share a region and callers borrow its composed rows.
  // Neither array can serve as the record of the original binding.
  const mapped = new Map<Int32Array | undefined, { bound: Int32Array; drawn: Int32Array }>();
  return (geometry) => {
    const source: unknown = geometry.userData.automovieSourceVertices;
    if (source !== undefined && !(source instanceof Int32Array))
      throw new Error("Invalid render region");
    const prior = mapped.get(source);
    if (prior) {
      const { bound, drawn } = prior;
      if (drawn.length !== bound.length || (source && source.length !== bound.length))
        throw new Error("Changed appearance vertex count");
      for (let i = 0; i < bound.length; ++i)
        if (drawn[i] !== bound[i] || (source && rows[source[i]!] !== bound[i]))
          throw new Error("Changed appearance vertex binding");
      return drawn;
    }
    const bound = source === undefined ? rows : source.map((index) => {
      const vertex = rows[index];
      if (vertex === undefined) throw new Error("Missing appearance vertex");
      return vertex;
    });
    const drawn = bound.slice();
    mapped.set(source, { bound, drawn });
    return drawn;
  };
}
