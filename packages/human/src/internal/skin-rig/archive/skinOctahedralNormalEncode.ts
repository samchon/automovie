/**
 * Encode one unit normal into two signed 16-bit octahedral coordinates.
 *
 * Implements the octahedral normal mapping of Cigolle et al. (2014), "A Survey
 * of Efficient Representations for Independent Unit Vectors", JCGT 3(2),
 * listing 1. Border coordinates where the lower-hemisphere fold zeroes one
 * axis are canonicalized to `+1` so encode -> decode -> encode is an exact
 * bijection for every quantized normal on the sphere.
 */
export function skinOctahedralNormalEncode(
  x: number,
  y: number,
  z: number,
): [number, number] {
  const sum: number = Math.abs(x) + Math.abs(y) + Math.abs(z);
  if (sum === 0) return [0, 0];
  let ox: number = x / sum;
  let oy: number = y / sum;
  if (z < 0) {
    const foldedX: number = (1 - Math.abs(oy)) * (ox >= 0 ? 1 : -1);
    const foldedY: number = (1 - Math.abs(ox)) * (oy >= 0 ? 1 : -1);
    ox = foldedX;
    oy = foldedY;
  }
  let qx: number = Math.max(-32767, Math.min(32767, Math.round(ox * 32767)));
  let qy: number = Math.max(-32767, Math.min(32767, Math.round(oy * 32767)));
  // On the folded outer border where one decoded component lands on exact zero
  // (`|qx| === 32767` with `qy < 0`, `|qy| === 32767` with `qx < 0`, and all
  // four south-pole corners `(±32767, ±32767)`), opposite signs represent the
  // same unit vector; canonicalize to the non-negative half-edge / `[32767, 32767]`.
  if (Math.abs(qx) === 32767 && qy < 0) qy = -qy;
  if (Math.abs(qy) === 32767 && qx < 0) qx = -qx;
  // I16 stores a single zero. Match it before decoding the prepared mesh.
  return [qx === 0 ? 0 : qx, qy === 0 ? 0 : qy];
}
