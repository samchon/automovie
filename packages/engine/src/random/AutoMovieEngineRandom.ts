import type { IAutoMovieRandom } from "@automovie/interface";

import { createRandom as internalCreateRandom } from "../internal/counter-random/createRandom";
import { deriveSeed as internalDeriveSeed } from "../internal/counter-random/deriveSeed";
import { hashFnv1a64 as internalHashFnv1a64 } from "../internal/counter-random/hashFnv1a64";
import { philox4x32 as internalPhilox4x32 } from "../internal/counter-random/philox4x32";
import { admitNoiseCoordinate } from "../internal/gradient-noise/admitNoiseCoordinate";
import { admitNoiseOctaves } from "../internal/gradient-noise/admitNoiseOctaves";
import { fadeGradientNoise } from "../internal/gradient-noise/fadeGradientNoise";

/**
 * The Engine's deterministic counter streams, seed derivation and seeded noise.
 * Random streams implement the IAutoMovieRandom contract.
 */
export namespace AutoMovieEngineRandom {
  /** Largest admitted 2D gradient-noise lattice coordinate magnitude, cells. */
  export const GRADIENT_NOISE_2_BOUND: number =
    33_554_432;

  /** Largest admitted 3D gradient-noise lattice coordinate magnitude, cells. */
  export const GRADIENT_NOISE_3_BOUND: number =
    65_536;

  /**
   * Create seeded two-dimensional fractal noise.
   *
   * @param seed Sixteen hexadecimal digits, as deriveSeed returns.
   * @param octaves Number of octaves, a positive integer.
   * @param roughness Amplitude ratio between successive octaves, in (0, 1).
   * @returns A deterministic noise function over two coordinates.
   */
  export function createFractalNoise2(
    seed: string,
    octaves: number,
    roughness: number,
  ): (x: number, y: number) => number {
    admitNoiseOctaves(octaves, roughness);
    const base: IAutoMovieRandom = createRandom(seed);
    const layers: ((x: number, y: number) => number)[] = [];
    let total: number = 0;
    for (let o: number = 0, amplitude: number = 1; o < octaves; ++o) {
      layers.push(
        createGradientNoise2(
          o === 0 ? base.seed : base.stream("octave", String(o)).seed,
        ),
      );
      total += amplitude;
      amplitude *= roughness;
    }
    const finest: number = 2 ** (octaves - 1);
    return (x: number, y: number): number => {
      admitNoiseCoordinate("x", x, finest, GRADIENT_NOISE_2_BOUND);
      admitNoiseCoordinate("y", y, finest, GRADIENT_NOISE_2_BOUND);
      let sum: number = 0;
      let frequency: number = 1;
      let amplitude: number = 1;
      for (const layer of layers) {
        sum += amplitude * layer(x * frequency, y * frequency);
        frequency *= 2;
        amplitude *= roughness;
      }
      return Math.max(-1, Math.min(1, sum / total));
    };
  }

  /**
   * Create seeded three-dimensional fractal noise.
   *
   * @param seed Sixteen hexadecimal digits, as deriveSeed returns.
   * @param octaves Number of octaves, a positive integer.
   * @param roughness Amplitude ratio between successive octaves, in (0, 1).
   * @returns A deterministic noise function over three coordinates.
   */
  export function createFractalNoise3(
    seed: string,
    octaves: number,
    roughness: number,
  ): (x: number, y: number, z: number) => number {
    admitNoiseOctaves(octaves, roughness);
    const base: IAutoMovieRandom = createRandom(seed);
    const layers: ((x: number, y: number, z: number) => number)[] = [];
    let total: number = 0;
    for (let o: number = 0, amplitude: number = 1; o < octaves; ++o) {
      layers.push(
        createGradientNoise3(
          o === 0 ? base.seed : base.stream("octave", String(o)).seed,
        ),
      );
      total += amplitude;
      amplitude *= roughness;
    }
    const finest: number = 2 ** (octaves - 1);
    return (x: number, y: number, z: number): number => {
      admitNoiseCoordinate("x", x, finest, GRADIENT_NOISE_3_BOUND);
      admitNoiseCoordinate("y", y, finest, GRADIENT_NOISE_3_BOUND);
      admitNoiseCoordinate("z", z, finest, GRADIENT_NOISE_3_BOUND);
      let sum: number = 0;
      let frequency: number = 1;
      let amplitude: number = 1;
      for (const layer of layers) {
        sum += amplitude * layer(x * frequency, y * frequency, z * frequency);
        frequency *= 2;
        amplitude *= roughness;
      }
      return Math.max(-1, Math.min(1, sum / total));
    };
  }

  /**
   * Create seeded two-dimensional gradient noise.
   *
   * @param seed Sixteen hexadecimal digits, as deriveSeed returns.
   * @returns A deterministic noise function over two coordinates.
   */
  export function createGradientNoise2(
    seed: string,
  ): (x: number, y: number) => number {
    const random: IAutoMovieRandom = createRandom(seed);
    const radix: number = 2 * GRADIENT_NOISE_2_BOUND + 2;

    // The dot product of corner (i, j)'s unit gradient with the offset (u, v)
    // from that corner; the gradient's angle is the corner's first 32-bit word.
    function corner(i: number, j: number, u: number, v: number): number {
      const angle: number =
        (random.uint32((i + GRADIENT_NOISE_2_BOUND) * radix + (j + GRADIENT_NOISE_2_BOUND)) / 4294967296) *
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

  /**
   * Create seeded three-dimensional gradient noise.
   *
   * @param seed Sixteen hexadecimal digits, as deriveSeed returns.
   * @returns A deterministic noise function over three coordinates.
   */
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
        ((i + GRADIENT_NOISE_3_BOUND) * radix + (j + GRADIENT_NOISE_3_BOUND)) * radix + (k + GRADIENT_NOISE_3_BOUND),
      );
      const height: number = 1 - (2 * block[0]) / 4294967296;
      const azimuth: number = (block[1] / 4294967296) * 2 * Math.PI;
      const ring: number = Math.sqrt(Math.max(0, 1 - height * height));
      return (
        ring * Math.cos(azimuth) * u + ring * Math.sin(azimuth) * v + height * w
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

  /**
   * Create a deterministic stream from sixteen hexadecimal seed digits.
   *
   * Read any nonnegative safe integer index in any order. The block gives four
   * unsigned words, uint32 gives its first word and float uses its first two
   * words for a result in [0, 1). The stream stores the seed in lowercase and
   * derives child streams from that text and the supplied ordered IDs.
   */
  export function createRandom(seed: string): IAutoMovieRandom {
    return internalCreateRandom(seed);
  }

  /**
   * Derive a 64-bit seed from the film seed and ordered stable IDs.
   *
   * Hash UTF-8 bytes with FNV-1a. A 0xff byte follows the film seed and each
   * ID, including empty fields. Pass IDs from the outermost owner inward.
   * The result contains sixteen lowercase hexadecimal digits.
   */
  export function deriveSeed(filmSeed: string, ...ids: string[]): string {
    return internalDeriveSeed(filmSeed, ...ids);
  }

  /**
   * Hash a byte iterable with 64-bit FNV-1a.
   *
   * Read each value's low eight bits after integer conversion. The result
   * contains sixteen lowercase hexadecimal digits. An empty iterable returns
   * the FNV-1a offset basis.
   */
  export function hashFnv1a64(bytes: Iterable<number>): string {
    return internalHashFnv1a64(bytes);
  }

  /**
   * Produce a Philox4x32-10 block from four counter words and two key words.
   *
   * Supply the counter least-significant word first. Each input word is
   * converted to an unsigned 32-bit integer. The returned four words depend
   * only on the supplied counter and key.
   */
  export function philox4x32(
    counter: readonly [number, number, number, number],
    key: readonly [number, number],
  ): [number, number, number, number] {
    return internalPhilox4x32(counter, key);
  }
}
