import type { IAutoMovieProceduralPattern } from "@automovie/interface";

/**
 * Procedural fields worked out apart from the engine, for small coordinates.
 *
 * Words are whole numbers taken modulo 2^32. Gradients are the vectors that
 * Perlin's paper lists, noise is the weighted sum over all eight corners, cell
 * distances are sorted over all 27 cubes, and octaves carry their weights
 * instead of a recurrence. A pattern is walked as a tree, so a node with
 * several parents is computed once for each of them.
 */
export namespace proceduralOracle {
  /** A place or a triple of words. */
  export type ITriple = readonly [number, number, number];

  /** The three PCG3D words of three whole numbers. */
  export function words(input: readonly [bigint, bigint, bigint]): [bigint, bigint, bigint] {
    let [a, b, c]: bigint[] = input.map((x: bigint): bigint => word(1664525n * x + 1013904223n));
    a = word(a! + b! * c!);
    b = word(b! + c! * a);
    c = word(c! + a * b);
    a ^= a >> 16n;
    b ^= b >> 16n;
    c ^= c >> 16n;
    a = word(a + b * c);
    b = word(b + c * a);
    c = word(c + a * b);
    return [a, b, c];
  }

  /** The words of one lattice cube in one stream of a seed. */
  export function cube(seed: number, layer: number, at: ITriple): [bigint, bigint, bigint] {
    const key: [bigint, bigint, bigint] = words([
      word(BigInt(seed)),
      word(BigInt(layer)),
      0x9e3779b9n,
    ]);
    return words([
      word(BigInt(at[0])) ^ key[0],
      word(BigInt(at[1])) ^ key[1],
      word(BigInt(at[2])) ^ key[2],
    ]);
  }

  /** One draw of a cube, in [0, 1). */
  export function random(seed: number, layer: number, at: ITriple): number {
    return Number(cube(seed, layer, floors(at))[0]) / 2 ** 32;
  }

  /** Perlin's noise as the weighted sum over all eight corners. */
  export function noise(seed: number, layer: number, at: ITriple): number {
    const origin: ITriple = floors(at);
    let sum: number = 0;
    for (let corner: number = 0; corner < 8; ++corner) {
      const step: ITriple = [corner & 1, (corner >> 1) & 1, (corner >> 2) & 1];
      const gradient: ITriple =
        GRADIENTS[
          Number(cube(seed, layer, [origin[0] + step[0], origin[1] + step[1], origin[2] + step[2]])[0] % 16n)
        ]!;
      let weight: number = 1;
      let rise: number = 0;
      for (let axis: number = 0; axis < 3; ++axis) {
        const inside: number = at[axis]! - origin[axis]!;
        weight *= step[axis] === 1 ? fade(inside) : fade(1 - inside);
        rise += gradient[axis]! * (inside - step[axis]!);
      }
      sum += weight * rise;
    }
    return sum;
  }

  /**
   * The octaves of a place, each with its own weight over the greatest one. A
   * power that leaves the range of a number is a weight or a frequency of its
   * limit, so the inputs keep the powers of `lacunarity` within the range.
   */
  export function fractal(
    seed: number,
    settings: IAutoMovieProceduralPattern.IFractal,
    at: ITriple,
  ): number {
    let place: ITriple = at;
    let sum: number = 0;
    let total: number = 0;
    for (let octave: number = 0; octave < settings.octaves; ++octave) {
      const weight: number =
        settings.gain > 1
          ? settings.gain ** (octave - settings.octaves + 1)
          : settings.gain ** octave;
      sum += weight * noise(seed, settings.layer + octave, place);
      total += weight;
      place = [
        place[0] * settings.lacunarity,
        place[1] * settings.lacunarity,
        place[2] * settings.lacunarity,
      ];
    }
    return sum / total;
  }

  /** The distances to the feature points of all 27 cubes, nearest first. */
  export function distances(seed: number, layer: number, at: ITriple): number[] {
    const origin: ITriple = floors(at);
    const all: number[] = [];
    for (let i: number = -1; i <= 1; ++i)
      for (let j: number = -1; j <= 1; ++j)
        for (let k: number = -1; k <= 1; ++k) {
          const own: ITriple = [origin[0] + i, origin[1] + j, origin[2] + k];
          const share: [bigint, bigint, bigint] = cube(seed, layer, own);
          all.push(
            Math.hypot(
              own[0] + Number(share[0]) / 2 ** 32 - at[0],
              own[1] + Number(share[1]) / 2 ** 32 - at[1],
              own[2] + Number(share[2]) / 2 ** 32 - at[2],
            ),
          );
        }
    return all.sort((a: number, b: number): number => a - b);
  }

  /** The value of a pattern at a place in features, not held to [0, 1]. */
  export function value(
    pattern: IAutoMovieProceduralPattern,
    seed: number,
    at: ITriple,
  ): number {
    const read = (child: IAutoMovieProceduralPattern): number => value(child, seed, at);
    const place = (own: IAutoMovieProceduralPattern.IPlace): ITriple => [
      read(own.x),
      read(own.y),
      read(own.z),
    ];
    switch (pattern.type) {
      case "constant":
        return pattern.value;
      case "coordinate":
        return (
          pattern.direction.x * at[0] + pattern.direction.y * at[1] + pattern.direction.z * at[2]
        );
      case "noise":
        return fractal(seed, pattern, place(pattern.at));
      case "cells":
        return distances(seed, pattern.layer, place(pattern.at))[pattern.nearest - 1]!;
      case "random":
        return random(seed, pattern.layer, place(pattern.at));
      case "sum":
        return pattern.of.map(read).reduce((a: number, b: number): number => a + b, 0);
      case "product":
        return pattern.of.map(read).reduce((a: number, b: number): number => a * b, 1);
      case "minimum":
        return Math.min(...pattern.of.map(read));
      case "maximum":
        return Math.max(...pattern.of.map(read));
      case "length":
        return Math.hypot(...pattern.of.map(read));
      case "floor":
        return Math.floor(read(pattern.of));
      case "sine":
        return Math.sin(read(pattern.of));
      case "ramp": {
        const x: number = read(pattern.of);
        const { keys }: IAutoMovieProceduralPattern.IRamp = pattern;
        const next: number = keys.findIndex(
          ({ at: own }: IAutoMovieProceduralPattern.IRampKey): boolean => own > x,
        );
        if (next === 0) return keys[0]!.value;
        if (next === -1) return keys.at(-1)!.value;
        const [a, b]: IAutoMovieProceduralPattern.IRampKey[] = keys.slice(next - 1, next + 1);
        return (a!.value * (b!.at - x) + b!.value * (x - a!.at)) / (b!.at - a!.at);
      }
    }
  }

  function word(value: bigint): bigint {
    return BigInt.asUintN(32, value);
  }

  function floors(at: ITriple): ITriple {
    return [Math.floor(at[0]), Math.floor(at[1]), Math.floor(at[2])];
  }

  /** The quintic of the paper. The two sides of a cube weigh `fade(t)` and `fade(1 - t)`. */
  function fade(t: number): number {
    return 6 * t ** 5 - 15 * t ** 4 + 10 * t ** 3;
  }

  /** The edges of a cube in the order of the paper, whose last four repeat a tetrahedron. */
  const GRADIENTS: readonly ITriple[] = [
    [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
    [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
    [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1],
    [1, 1, 0], [0, -1, 1], [-1, 1, 0], [0, -1, -1],
  ];
}
