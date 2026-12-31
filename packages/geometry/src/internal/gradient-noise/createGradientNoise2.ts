import { GRADIENT_NOISE_2_BOUND } from "./GRADIENT_NOISE_2_BOUND";
import type { INoiseCorners2 } from "./INoiseCorners2";
import { admitNoiseCoordinate } from "./admitNoiseCoordinate";
import { fadeGradientNoise } from "./fadeGradientNoise";
import { prepareNoiseCorners2 } from "./prepareNoiseCorners2";

/**
 * One octave of gradient noise, without its slope.
 *
 * It blends the corners in the same order as createGradientNoise2Slope, so both
 * give the same value.
 */
export function createGradientNoise2(
  seed: string,
): (x: number, y: number) => number {
  const corners: (i: number, j: number) => INoiseCorners2 =
    prepareNoiseCorners2(seed);
  return (x: number, y: number): number => {
    admitNoiseCoordinate("x", x, 1, GRADIENT_NOISE_2_BOUND);
    admitNoiseCoordinate("y", y, 1, GRADIENT_NOISE_2_BOUND);
    const i: number = Math.floor(x);
    const j: number = Math.floor(y);
    const u: number = x - i;
    const v: number = y - j;
    const su: number = fadeGradientNoise(u);
    const cell: INoiseCorners2 = corners(i, j);
    const n00: number = cell.x00 * u + cell.y00 * v;
    const n10: number = cell.x10 * (u - 1) + cell.y10 * v;
    const n01: number = cell.x01 * u + cell.y01 * (v - 1);
    const n11: number = cell.x11 * (u - 1) + cell.y11 * (v - 1);
    const near: number = n00 + su * (n10 - n00);
    const far: number = n01 + su * (n11 - n01);
    const value: number =
      (near + fadeGradientNoise(v) * (far - near)) * Math.SQRT2;
    return Math.max(-1, Math.min(1, value));
  };
}
