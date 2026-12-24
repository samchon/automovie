import { inflateSync } from "fflate/browser";

/**
 * Restore the offsets of a movement shape from whole steps.
 *
 * @param steps Steps per unit.
 * @param remaining Values the archive may still expand to.
 */
export function unpackHumanSkinSteps(
  bytes: Uint8Array,
  count: unknown,
  steps: number,
  remaining: number,
): Float32Array {
  if (
    typeof count !== "number" ||
    !Number.isSafeInteger(count) ||
    count < 1024 ||
    count % 3 !== 0 ||
    count > remaining
  )
    throw new Error("Invalid prepared skin shape bounds");
  // One byte more tells a stream that would overflow a full destination.
  const planes: Uint8Array = inflateSync(bytes, {
    out: new Uint8Array(3 * count + 1),
  });
  if (planes.length !== 3 * count)
    throw new Error("Invalid prepared skin shape length");
  const out: Float32Array = new Float32Array(count);
  const middle: number = count;
  const high: number = 2 * count;
  let o: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    let whole: number = 0;
    for (let i: number = axis; i < count; i += 3, ++o) {
      const folded: number =
        planes[o]! | (planes[middle + o]! << 8) | (planes[high + o]! << 16);
      const difference: number = (folded >>> 1) ^ -(folded & 1);
      whole = ((whole + difference) << 8) >> 8;
      out[i] = whole / steps;
    }
  }
  return out;
}
