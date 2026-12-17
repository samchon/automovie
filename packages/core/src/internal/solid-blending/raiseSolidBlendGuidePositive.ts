import { powBinary64 } from "../binary64/binary64Operations";

/** The positive deficit and its two derivatives through the soft onset. */
export function raiseSolidBlendGuidePositive(
  deficit: number,
  width: number,
): [number, number, number] {
  if (deficit >= width) return [deficit, 1, 0];
  const t: number = deficit / width;
  const weight: number = powBinary64(t, 3) * (10 - 15 * t + 6 * t * t);
  const first: number = 30 * t * t * (1 - t) ** 2;
  const second: number = 60 * t * (1 - t) * (1 - 2 * t);
  return [
    deficit * weight,
    weight + t * first,
    (2 * first + t * second) / width,
  ];
}
