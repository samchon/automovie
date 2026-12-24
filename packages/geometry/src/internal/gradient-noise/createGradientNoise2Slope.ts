import type { IAutoMovieRandom } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { createRandom } from "../counter-random/createRandom";
import { GRADIENT_NOISE_2_BOUND } from "./GRADIENT_NOISE_2_BOUND";
import type { INoiseSlope2 } from "./INoiseSlope2";
import { admitNoiseCoordinate } from "./admitNoiseCoordinate";
import { fadeGradientNoise } from "./fadeGradientNoise";

/**
 * One octave of gradient noise with its exact slope.
 *
 * Perlin 2002, "Improving Noise", with each corner's unit gradient drawn from
 * the counter stream at the corner's lattice index. The slope is the derivative
 * of that blend, which `noised` of Quilez, "Gradient noise derivatives"
 * (iquilezles.org/articles/gradientnoise), reads from the same four corners.
 */
export function createGradientNoise2Slope(
  seed: string,
): (x: number, y: number) => INoiseSlope2 {
  const random: IAutoMovieRandom = createRandom(seed);
  const radix: number = 2 * GRADIENT_NOISE_2_BOUND + 2;

  // The unit gradient of corner (i, j); its angle is the corner's first 32-bit
  // word.
  function gradient(i: number, j: number): readonly [number, number] {
    const angle: number =
      (random.uint32(
        (i + GRADIENT_NOISE_2_BOUND) * radix + (j + GRADIENT_NOISE_2_BOUND),
      ) /
        4294967296) *
      2 *
      Math.PI;
    return [cosBinary64(angle), sinBinary64(angle)];
  }
  // The corners of the cell read last. Neighbouring points mostly share a cell,
  // and drawing its four gradients is most of the work.
  let lastI: number = NaN;
  let lastJ: number = NaN;
  let x00: number = 0;
  let y00: number = 0;
  let x10: number = 0;
  let y10: number = 0;
  let x01: number = 0;
  let y01: number = 0;
  let x11: number = 0;
  let y11: number = 0;
  return (x: number, y: number): INoiseSlope2 => {
    admitNoiseCoordinate("x", x, 1, GRADIENT_NOISE_2_BOUND);
    admitNoiseCoordinate("y", y, 1, GRADIENT_NOISE_2_BOUND);
    const i: number = Math.floor(x);
    const j: number = Math.floor(y);
    const u: number = x - i;
    const v: number = y - j;
    const su: number = fadeGradientNoise(u);
    const sv: number = fadeGradientNoise(v);
    const du: number = fadeSlope(u);
    const dv: number = fadeSlope(v);
    if (i !== lastI || j !== lastJ) {
      [x00, y00] = gradient(i, j);
      [x10, y10] = gradient(i + 1, j);
      [x01, y01] = gradient(i, j + 1);
      [x11, y11] = gradient(i + 1, j + 1);
      lastI = i;
      lastJ = j;
    }
    const n00: number = x00 * u + y00 * v;
    const n10: number = x10 * (u - 1) + y10 * v;
    const n01: number = x01 * u + y01 * (v - 1);
    const n11: number = x11 * (u - 1) + y11 * (v - 1);
    const near: number = n00 + su * (n10 - n00);
    const far: number = n01 + su * (n11 - n01);
    const nearX: number = x00 + su * (x10 - x00) + du * (n10 - n00);
    const farX: number = x01 + su * (x11 - x01) + du * (n11 - n01);
    const nearY: number = y00 + su * (y10 - y00);
    const farY: number = y01 + su * (y11 - y01);
    const value: number = (near + sv * (far - near)) * Math.SQRT2;
    return {
      value: Math.max(-1, Math.min(1, value)),
      x: (nearX + sv * (farX - nearX)) * Math.SQRT2,
      y: (nearY + sv * (farY - nearY) + dv * (far - near)) * Math.SQRT2,
    };
  };
}

/** The derivative `30t^4 - 60t^3 + 30t^2` of `fadeGradientNoise`. */
function fadeSlope(t: number): number {
  return 30 * t * t * (t * (t - 2) + 1);
}
