import type { IAutoMovieRandom } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { createRandom } from "../counter-random/createRandom";
import { GRADIENT_NOISE_3_BOUND } from "./GRADIENT_NOISE_3_BOUND";
import { admitNoiseCoordinate } from "./admitNoiseCoordinate";
import { fadeGradientNoise } from "./fadeGradientNoise";

/**
 * One octave of three-dimensional gradient noise.
 *
 * Perlin 2002, "Improving Noise", with each corner's unit gradient drawn
 * uniformly on the sphere from the counter stream at the corner's lattice index.
 */
export function createGradientNoise3(
  seed: string,
): (x: number, y: number, z: number) => number {
  const random: IAutoMovieRandom = createRandom(seed);
  const radix: number = 2 * GRADIENT_NOISE_3_BOUND + 2;
  const scale: number = 2 / Math.sqrt(3);

  // The unit gradients at the corners of the cell read last, three numbers each,
  // stepping along x first, then y, then z. Neighbouring points mostly share a
  // cell, and drawing its eight gradients is most of the work.
  const gradients: Float64Array = new Float64Array(24);
  let lastI: number | null = null;
  let lastJ: number | null = null;
  let lastK: number | null = null;

  // Draw the gradient of corner (i, j, k). The block's first word gives its
  // height and the second its azimuth.
  function draw(at: number, i: number, j: number, k: number): void {
    const block: [number, number, number, number] = random.block(
      ((i + GRADIENT_NOISE_3_BOUND) * radix + (j + GRADIENT_NOISE_3_BOUND)) *
        radix +
        (k + GRADIENT_NOISE_3_BOUND),
    );
    const height: number = 1 - (2 * block[0]) / 4294967296;
    const azimuth: number = (block[1] / 4294967296) * 2 * Math.PI;
    const ring: number = Math.sqrt(Math.max(0, 1 - height * height));
    gradients[at] = ring * cosBinary64(azimuth);
    gradients[at + 1] = ring * sinBinary64(azimuth);
    gradients[at + 2] = height;
  }

  // The dot product of a kept gradient with the offset (u, v, w) from its corner.
  function corner(at: number, u: number, v: number, w: number): number {
    return (
      gradients[at]! * u + gradients[at + 1]! * v + gradients[at + 2]! * w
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
    if (i !== lastI || j !== lastJ || k !== lastK) {
      for (let n: number = 0; n < 8; ++n)
        draw(3 * n, i + (n & 1), j + ((n >> 1) & 1), k + (n >> 2));
      lastI = i;
      lastJ = j;
      lastK = k;
    }

    // Blend along x on each of the four edges, then along y, then along z.
    function edge(at: number, dj: number, dk: number): number {
      const a: number = corner(at, u, v - dj, w - dk);
      const b: number = corner(at + 3, u - 1, v - dj, w - dk);
      return a + su * (b - a);
    }
    const e00: number = edge(0, 0, 0);
    const e10: number = edge(6, 1, 0);
    const e01: number = edge(12, 0, 1);
    const e11: number = edge(18, 1, 1);
    const near: number = e00 + sv * (e10 - e00);
    const far: number = e01 + sv * (e11 - e01);
    const value: number = (near + sw * (far - near)) * scale;
    return Math.max(-1, Math.min(1, value));
  };
}
