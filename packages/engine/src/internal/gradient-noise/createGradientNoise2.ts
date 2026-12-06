import type { IAutoMovieRandom } from "@automovie/interface";

import { createRandom } from "../counter-random/createRandom";
import { GRADIENT_NOISE_2_BOUND } from "./GRADIENT_NOISE_2_BOUND";
import { admitNoiseCoordinate } from "./admitNoiseCoordinate";
import { fadeGradientNoise } from "./fadeGradientNoise";

// Perlin 2002, "Improving Noise", with each corner's unit gradient drawn from
// the counter stream at the corner's lattice index.
export function createGradientNoise2(
  seed: string,
): (x: number, y: number) => number {
  const random: IAutoMovieRandom = createRandom(seed);
  const radix: number = 2 * GRADIENT_NOISE_2_BOUND + 2;

  // The dot product of corner (i, j)'s unit gradient with the offset (u, v)
  // from that corner; the gradient's angle is the corner's first 32-bit word.
  function corner(i: number, j: number, u: number, v: number): number {
    const angle: number =
      (random.uint32(
        (i + GRADIENT_NOISE_2_BOUND) * radix + (j + GRADIENT_NOISE_2_BOUND),
      ) /
        4294967296) *
      2 *
      Math.PI;
    return Math.cos(angle) * u + Math.sin(angle) * v;
  }
  return (x: number, y: number): number => {
    admitNoiseCoordinate("x", x, 1, GRADIENT_NOISE_2_BOUND);
    admitNoiseCoordinate("y", y, 1, GRADIENT_NOISE_2_BOUND);
    const i: number = Math.floor(x);
    const j: number = Math.floor(y);
    const u: number = x - i;
    const v: number = y - j;
    const su: number = fadeGradientNoise(u);
    const sv: number = fadeGradientNoise(v);
    const n00: number = corner(i, j, u, v);
    const n10: number = corner(i + 1, j, u - 1, v);
    const n01: number = corner(i, j + 1, u, v - 1);
    const n11: number = corner(i + 1, j + 1, u - 1, v - 1);
    const near: number = n00 + su * (n10 - n00);
    const far: number = n01 + su * (n11 - n01);
    const value: number = (near + sv * (far - near)) * Math.SQRT2;
    return Math.max(-1, Math.min(1, value));
  };
}
