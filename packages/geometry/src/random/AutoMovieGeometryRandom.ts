import type { IAutoMovieRandom } from "@automovie/interface";

import { createRandom as internalCreateRandom } from "../internal/counter-random/createRandom";
import { deriveSeed as internalDeriveSeed } from "../internal/counter-random/deriveSeed";
import { hashFnv1a64 as internalHashFnv1a64 } from "../internal/counter-random/hashFnv1a64";
import { philox4x32 as internalPhilox4x32 } from "../internal/counter-random/philox4x32";
import { GRADIENT_NOISE_2_BOUND as INTERNAL_GRADIENT_NOISE_2_BOUND } from "../internal/gradient-noise/GRADIENT_NOISE_2_BOUND";
import { GRADIENT_NOISE_3_BOUND as INTERNAL_GRADIENT_NOISE_3_BOUND } from "../internal/gradient-noise/GRADIENT_NOISE_3_BOUND";
import { createFractalNoise2 as internalCreateFractalNoise2 } from "../internal/gradient-noise/createFractalNoise2";
import { createFractalNoise3 as internalCreateFractalNoise3 } from "../internal/gradient-noise/createFractalNoise3";
import { createGradientNoise2 as internalCreateGradientNoise2 } from "../internal/gradient-noise/createGradientNoise2";
import { createGradientNoise3 as internalCreateGradientNoise3 } from "../internal/gradient-noise/createGradientNoise3";

/**
 * The Engine's deterministic counter streams, seed derivation and seeded noise.
 * Random streams implement the IAutoMovieRandom contract.
 */
export namespace AutoMovieGeometryRandom {
  /** Largest admitted 2D gradient-noise lattice coordinate magnitude, cells. */
  export const GRADIENT_NOISE_2_BOUND: number =
    INTERNAL_GRADIENT_NOISE_2_BOUND;

  /** Largest admitted 3D gradient-noise lattice coordinate magnitude, cells. */
  export const GRADIENT_NOISE_3_BOUND: number =
    INTERNAL_GRADIENT_NOISE_3_BOUND;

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
    return internalCreateFractalNoise2(seed, octaves, roughness);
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
    return internalCreateFractalNoise3(seed, octaves, roughness);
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
    return internalCreateGradientNoise2(seed);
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
    return internalCreateGradientNoise3(seed);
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

  /** Keep the first thirteen hexadecimal digits of a child seed as an exact 52-bit draw seed. */
  export function deriveNumericSeed(seed: number, ...ids: string[]): number {
    return Number.parseInt(deriveSeed(String(seed), ...ids).slice(0, 13), 16);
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
