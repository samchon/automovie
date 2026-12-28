import { QUADRIC } from "./QUADRIC";

/**
 * Move a removed vertex's quadric onto its surviving neighbour (`to >= 0`),
 * or distribute it equally across the `ringCount` distinct neighbours around
 * its hole (`to < 0`).
 *
 * Because `from` is absent from `ring` and the first `ringCount` entries in
 * `ring` are distinct, `quadrics[QUADRIC * from + k]` stays constant across
 * recipients; dividing each component once into `scratch` is bit-exact with
 * per-recipient division while cutting source reads and divisions from
 * `QUADRIC * ringCount` to `QUADRIC`.
 */
export function shareQuadric(
  quadrics: Float64Array,
  from: number,
  to: number,
  ring: ArrayLike<number>,
  ringCount: number,
  scratch: Float64Array | null,
): void {
  const fromOff: number = QUADRIC * from;
  if (to >= 0) {
    const toOff: number = QUADRIC * to;
    for (let k: number = 0; k < QUADRIC; ++k)
      quadrics[toOff + k] = quadrics[toOff + k]! + quadrics[fromOff + k]!;
    return;
  }
  if (ringCount <= 0) return;
  const share: Float64Array = scratch ?? new Float64Array(QUADRIC);
  for (let k: number = 0; k < QUADRIC; ++k)
    share[k] = quadrics[fromOff + k]! / ringCount;
  for (let r: number = 0; r < ringCount; ++r) {
    const toOff: number = QUADRIC * ring[r]!;
    for (let k: number = 0; k < QUADRIC; ++k)
      quadrics[toOff + k] = quadrics[toOff + k]! + share[k]!;
  }
}
