/**
 * Decode packed signed 16-bit octahedral pairs directly into a `Float32Array`
 * of unit vertex normals without intermediate tuple or `number[]` boxing.
 *
 * Uses the same exact integer-unit inverse octahedral mapping as
 * `skinOctahedralNormalDecode` (Cigolle et al. 2014, JCGT 3(2), listing 2) so
 * equivalent folded borders and south-pole corners decode identically; storing
 * into `Float32Array` applies IEEE-754 binary32 rounding identical to
 * `Math.fround`.
 */
export function decodeOctahedralNormals(source: Int16Array): Float32Array {
  const vertices: number = source.length / 2;
  const out: Float32Array = new Float32Array(3 * vertices);
  for (let v: number = 0; v < vertices; ++v) {
    const ix: number = Math.max(-32767, Math.min(32767, source[2 * v]!));
    const iy: number = Math.max(-32767, Math.min(32767, source[2 * v + 1]!));
    const iz: number = 32767 - Math.abs(ix) - Math.abs(iy);
    const t: number = iz < 0 ? -iz : 0;
    const rx: number = ix + (ix >= 0 ? -t : t);
    const ry: number = iy + (iy >= 0 ? -t : t);
    const x: number = rx === 0 ? 0 : rx;
    const y: number = ry === 0 ? 0 : ry;
    const z: number = iz === 0 ? 0 : iz;
    const length: number = Math.hypot(x, y, z) || 1;
    out[3 * v] = x / length;
    out[3 * v + 1] = y / length;
    out[3 * v + 2] = z / length;
  }
  return out;
}
