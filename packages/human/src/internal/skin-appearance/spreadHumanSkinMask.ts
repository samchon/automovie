import type { IHumanSkinMask } from "./IHumanSkinMask";

/** Spread listed weights over all vertices, zero where none is listed. */
export function spreadHumanSkinMask(
  { vertices, weights }: IHumanSkinMask,
  count: number,
): Float32Array {
  const out: Float32Array = new Float32Array(count);
  for (let i: number = 0; i < vertices.length; ++i)
    out[vertices[i]!] = weights[i]!;
  return out;
}
