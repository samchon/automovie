import type { ILoftComposition } from "./ILoftComposition";

/**
 * Direction in which the distance to several joined skins grows, by the weight of each.
 *
 * Where two skins level each other out, it is shorter than one. It is never longer: a join
 * may weigh one skin above one and the other below zero, but the angle to a further skin
 * is read from the direction.
 */
export function slopeLoftReading(
  { parts }: ILoftComposition.IReading,
): [number, number, number] {
  const n: [number, number, number] = [0, 0, 0];
  for (const { weight, reading: { normal } } of parts)
    for (let i = 0; i < 3; ++i) n[i]! += weight * normal[i]!;
  const square: number = n[0] * n[0] + n[1] * n[1] + n[2] * n[2];
  if (square <= 1) return n;
  const length: number = Math.sqrt(square);
  return [n[0] / length, n[1] / length, n[2] / length];
}
