import type { IAutoMovieRandom } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { createRandom } from "../counter-random/createRandom";
import { GRADIENT_NOISE_3_BOUND } from "./GRADIENT_NOISE_3_BOUND";
import { admitNoiseCoordinate } from "./admitNoiseCoordinate";
import { fadeGradientNoise } from "./fadeGradientNoise";

// Perlin 2002, "Improving Noise", with each corner's unit gradient drawn
// uniformly on the sphere from the counter stream at the corner's lattice index.
export function createGradientNoise3(
  seed: string,
): (x: number, y: number, z: number) => number {
  const random: IAutoMovieRandom = createRandom(seed);
  const radix: number = 2 * GRADIENT_NOISE_3_BOUND + 2;
  const scale: number = 2 / Math.sqrt(3);

  // The dot product of corner (i, j, k)'s unit gradient with the offset
  // (u, v, w) from it; the block's first word gives the gradient's height and
  // its second the azimuth.
  function corner(
    i: number,
    j: number,
    k: number,
    u: number,
    v: number,
    w: number,
  ): number {
    const block: [number, number, number, number] = random.block(
      ((i + GRADIENT_NOISE_3_BOUND) * radix + (j + GRADIENT_NOISE_3_BOUND)) *
        radix +
        (k + GRADIENT_NOISE_3_BOUND),
    );
    const height: number = 1 - (2 * block[0]) / 4294967296;
    const azimuth: number = (block[1] / 4294967296) * 2 * Math.PI;
    const ring: number = Math.sqrt(Math.max(0, 1 - height * height));
    return (
      ring * cosBinary64(azimuth) * u +
        ring * sinBinary64(azimuth) * v +
        height * w
    );
  }
  return (x: number, y: number, z: number): number => {
    admitNoiseCoordinate("x", x, 1, GRADIENT_NOISE_3_BOUND);
    admitNoiseCoordinate("y", y, 1, GRADIENT_NOISE_3_BOUND);
    admitNoiseCoordinate("z", z, 1, GRADIENT_NOISE_3_BOUND);
    const i: number = Math.floor(x);
    const j: number = Math.floor(y);
    const k: number = Math.floor(z);
    const u: number = x - i;
    const v: number = y - j;
    const w: number = z - k;
    const su: number = fadeGradientNoise(u);
    const sv: number = fadeGradientNoise(v);
    const sw: number = fadeGradientNoise(w);

    // Blend along x on each of the four edges, then along y, then along z.
    function edge(dj: number, dk: number): number {
      const a: number = corner(i, j + dj, k + dk, u, v - dj, w - dk);
      const b: number = corner(i + 1, j + dj, k + dk, u - 1, v - dj, w - dk);
      return a + su * (b - a);
    }
    const e00: number = edge(0, 0);
    const e10: number = edge(1, 0);
    const e01: number = edge(0, 1);
    const e11: number = edge(1, 1);
    const near: number = e00 + sv * (e10 - e00);
    const far: number = e01 + sv * (e11 - e01);
    const value: number = (near + sw * (far - near)) * scale;
    return Math.max(-1, Math.min(1, value));
  };
}
