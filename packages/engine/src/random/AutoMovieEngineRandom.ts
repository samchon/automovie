import type { IAutoMovieRandom } from "@automovie/interface";

import { AutoMovieEngineRandomBounds } from "./internal/AutoMovieEngineRandomBounds";
import { admitNoiseOctaves } from "./internal/admitNoiseOctaves";
import { admitNoiseCoordinate } from "./internal/admitNoiseCoordinate";
import { fadeGradientNoise } from "./internal/fadeGradientNoise";

/**
 * The Engine's deterministic counter streams, seed derivation and seeded noise.
 * Random streams implement the IAutoMovieRandom contract.
 */
export namespace AutoMovieEngineRandom {
  /** Largest admitted 2D gradient-noise lattice coordinate magnitude, cells. */
  export const GRADIENT_NOISE_2_BOUND: number =
    AutoMovieEngineRandomBounds.GRADIENT_NOISE_2;

  /** Largest admitted 3D gradient-noise lattice coordinate magnitude, cells. */
  export const GRADIENT_NOISE_3_BOUND: number =
    AutoMovieEngineRandomBounds.GRADIENT_NOISE_3;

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
      admitNoiseCoordinate("x", x, finest, AutoMovieEngineRandomBounds.GRADIENT_NOISE_2);
      admitNoiseCoordinate("y", y, finest, AutoMovieEngineRandomBounds.GRADIENT_NOISE_2);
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
      admitNoiseCoordinate("x", x, finest, AutoMovieEngineRandomBounds.GRADIENT_NOISE_3);
      admitNoiseCoordinate("y", y, finest, AutoMovieEngineRandomBounds.GRADIENT_NOISE_3);
      admitNoiseCoordinate("z", z, finest, AutoMovieEngineRandomBounds.GRADIENT_NOISE_3);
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
    const radix: number = 2 * AutoMovieEngineRandomBounds.GRADIENT_NOISE_2 + 2;

    // The dot product of corner (i, j)'s unit gradient with the offset (u, v)
    // from that corner; the gradient's angle is the corner's first 32-bit word.
    function corner(i: number, j: number, u: number, v: number): number {
      const angle: number =
        (random.uint32((i + AutoMovieEngineRandomBounds.GRADIENT_NOISE_2) * radix + (j + AutoMovieEngineRandomBounds.GRADIENT_NOISE_2)) / 4294967296) *
        2 *
        Math.PI;
      return Math.cos(angle) * u + Math.sin(angle) * v;
    }
    return (x: number, y: number): number => {
      admitNoiseCoordinate("x", x, 1, AutoMovieEngineRandomBounds.GRADIENT_NOISE_2);
      admitNoiseCoordinate("y", y, 1, AutoMovieEngineRandomBounds.GRADIENT_NOISE_2);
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
    const radix: number = 2 * AutoMovieEngineRandomBounds.GRADIENT_NOISE_3 + 2;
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
        ((i + AutoMovieEngineRandomBounds.GRADIENT_NOISE_3) * radix + (j + AutoMovieEngineRandomBounds.GRADIENT_NOISE_3)) * radix + (k + AutoMovieEngineRandomBounds.GRADIENT_NOISE_3),
      );
      const height: number = 1 - (2 * block[0]) / 4294967296;
      const azimuth: number = (block[1] / 4294967296) * 2 * Math.PI;
      const ring: number = Math.sqrt(Math.max(0, 1 - height * height));
      return (
        ring * Math.cos(azimuth) * u + ring * Math.sin(azimuth) * v + height * w
      );
    }
    return (x: number, y: number, z: number): number => {
      admitNoiseCoordinate("x", x, 1, AutoMovieEngineRandomBounds.GRADIENT_NOISE_3);
      admitNoiseCoordinate("y", y, 1, AutoMovieEngineRandomBounds.GRADIENT_NOISE_3);
      admitNoiseCoordinate("z", z, 1, AutoMovieEngineRandomBounds.GRADIENT_NOISE_3);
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
    const key: [number, number] = [
      parseInt(seed.slice(8), 16) >>> 0,
      parseInt(seed.slice(0, 8), 16) >>> 0,
    ];
    function block(index: number): [number, number, number, number] {
      return philox4x32(
        [index >>> 0, Math.floor(index / 0x100000000) >>> 0, 0, 0],
        key,
      );
    }
    return {
      seed: seed.toLowerCase(),
      block,
      uint32: (index: number): number => block(index)[0],
      float: (index: number): number => {
        // 53 random bits: 27 from the first word and 26 from the second.
        const [a, b]: [number, number, number, number] = block(index);
        return ((a >>> 5) * 67108864 + (b >>> 6)) / 9007199254740992;
      },
      stream: (...ids: string[]): IAutoMovieRandom =>
        createRandom(deriveSeed(seed.toLowerCase(), ...ids)),
    };
  }

  /**
   * Derive a 64-bit seed from the film seed and ordered stable IDs.
   *
   * Hash UTF-8 bytes with FNV-1a. A 0xff byte follows the film seed and each
   * ID, including empty fields. Pass IDs from the outermost owner inward.
   * The result contains sixteen lowercase hexadecimal digits.
   */
  export function deriveSeed(filmSeed: string, ...ids: string[]): string {
    return hashFnv1a64(seedBytes(filmSeed, ids));
  }

  /**
   * Hash a byte iterable with 64-bit FNV-1a.
   *
   * Read each value's low eight bits after integer conversion. The result
   * contains sixteen lowercase hexadecimal digits. An empty iterable returns
   * the FNV-1a offset basis.
   */
  export function hashFnv1a64(bytes: Iterable<number>): string {
    let high: number = 0xcbf29ce4;
    let low: number = 0x84222325;
    for (const byte of bytes) {
      low = (low ^ (byte & 0xff)) >>> 0;
      const product: number = low * 0x1b3;
      high =
        (Math.imul(high, 0x1b3) +
          Math.floor(product / 0x100000000) +
          (low << 8)) >>>
        0;
      low = product >>> 0;
    }
    return high.toString(16).padStart(8, "0") + low.toString(16).padStart(8, "0");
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
    let [c0, c1, c2, c3]: [number, number, number, number] = [
      counter[0] >>> 0,
      counter[1] >>> 0,
      counter[2] >>> 0,
      counter[3] >>> 0,
    ];
    let k0: number = key[0] >>> 0;
    let k1: number = key[1] >>> 0;
    for (let round: number = 0; round < 10; round++) {
      if (round > 0) {
        k0 = (k0 + 0x9e3779b9) >>> 0;
        k1 = (k1 + 0xbb67ae85) >>> 0;
      }
      const [hi0, lo0]: [number, number] = multiply(0xd2511f53, c0);
      const [hi1, lo1]: [number, number] = multiply(0xcd9e8d57, c2);
      [c0, c1, c2, c3] = [(hi1 ^ c1 ^ k0) >>> 0, lo1, (hi0 ^ c3 ^ k1) >>> 0, lo0];
    }
    return [c0, c1, c2, c3];
  }

  /* Keep each source chunk bounded and retain pairs across UTF-16 boundaries. */
  function* seedBytes(
    filmSeed: string,
    ids: readonly string[],
  ): IterableIterator<number> {
    const encoder: TextEncoder = new TextEncoder();
    const chunkUnits: number = 4096;
    for (let field: number = 0; field <= ids.length; ++field) {
      const text: string = field === 0 ? filmSeed : ids[field - 1]!;
      for (let start: number = 0; start < text.length; ) {
        let end: number = Math.min(start + chunkUnits, text.length);
        const last: number = text.charCodeAt(end - 1);
        if (end < text.length && last >= 0xd800 && last <= 0xdbff) --end;
        yield* encoder.encode(text.slice(start, end));
        start = end;
      }
      yield 0xff;
    }
  }

  /*
   * The high and low 32-bit words of an exact 32 x 32 -> 64 unsigned product, by
   * 16-bit limbs so no partial sum exceeds 2^53.
   */
  function multiply(a: number, b: number): [number, number] {
    const al: number = a & 0xffff;
    const ah: number = a >>> 16;
    const bl: number = b & 0xffff;
    const bh: number = b >>> 16;
    const low: number = al * bl;
    const cross1: number = ah * bl;
    const cross2: number = al * bh;
    const carry: number = (low >>> 16) + (cross1 & 0xffff) + (cross2 & 0xffff);
    const high: number =
      (ah * bh + (cross1 >>> 16) + (cross2 >>> 16) + (carry >>> 16)) >>> 0;
    return [high, Math.imul(a, b) >>> 0];
  }
}
