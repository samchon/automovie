/**
 * Decode packed signed 16-bit octahedral pairs directly into a `Float32Array`
 * of unit vertex normals without intermediate tuple or `number[]` boxing.
 *
 * Uses the same inverse octahedral mapping as `skinOctahedralNormalDecode`
 * (Cigolle et al. 2014, JCGT 3(2), listing 2); storing into `Float32Array`
 * applies IEEE-754 binary32 rounding identical to `Math.fround`.
 */
export function decodeOctahedralNormals(source: Int16Array): Float32Array {
  const vertices: number = source.length / 2;
  const out: Float32Array = new Float32Array(3 * vertices);
  for (let v: number = 0; v < vertices; ++v) {
    const ox: number = Math.max(-1, Math.min(1, source[2 * v]! / 32767));
    const oy: number = Math.max(-1, Math.min(1, source[2 * v + 1]! / 32767));
    const z: number = 1 - Math.abs(ox) - Math.abs(oy);
    const t: number = Math.max(-z, 0);
    const x: number = ox + (ox >= 0 ? -t : t);
    const y: number = oy + (oy >= 0 ? -t : t);
    const length: number = Math.hypot(x, y, z) || 1;
    out[3 * v] = x / length;
    out[3 * v + 1] = y / length;
    out[3 * v + 2] = z / length;
  }
  return out;
}
