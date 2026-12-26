import type { ILoftComposition } from "./ILoftComposition";

/**
 * Direction in which the distance to several joined skins grows, by the weight of each.
 * Where two skins level each other out, it is shorter than one.
 */
export function slopeLoftReading({ parts }: ILoftComposition.IReading): [number, number, number] {
  const n: [number, number, number] = [0, 0, 0];
  for (const { weight, reading: { normal } } of parts)
    for (let i = 0; i < 3; ++i) n[i]! += weight * normal[i]!;
  return n;
}
