import type { IRoomToneSlope } from "./IRoomToneSlope";

/** Power response of the slope at an angular frequency in radians per sample. */
export function roomToneSlopePower(
  slope: readonly IRoomToneSlope[],
  omega: number,
): number {
  const cosine: number = Math.cos(omega);
  let power: number = 1;
  for (const { b0, b1, a1 } of slope)
    power *=
      (b0 * b0 + b1 * b1 + 2 * b0 * b1 * cosine) /
      (1 + a1 * a1 + 2 * a1 * cosine);
  return power;
}
