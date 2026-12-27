import { AutoMovieGeometryRandom } from "./AutoMovieGeometryRandom";
import { namedFacts, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { makeRng } from "../internal/test/engine/makeRng";

describe("AutoMovieGeometryRandom", (): void => {
  test("uses only the low eight bits of each FNV-1a byte", (): void => {
    assert.equal(AutoMovieGeometryRandom.hashFnv1a64([0x161]), "af63dc4c8601ec8c");
  });

  test("keeps seeded noise smooth, aperiodic and zero on the lattice", (): void => {
    /** One noise sampler, either dimension, taking a point as an array. */
    type Sampler = (point: readonly number[]) => number;

    const seed: string = AutoMovieGeometryRandom.deriveSeed("noise", "a");
    const other: string = AutoMovieGeometryRandom.deriveSeed("noise", "b");
    const noise2: (x: number, y: number) => number =
      AutoMovieGeometryRandom.createGradientNoise2(seed);
    const noise3: (x: number, y: number, z: number) => number =
      AutoMovieGeometryRandom.createGradientNoise3(seed);
    const fractal2: (x: number, y: number) => number =
      AutoMovieGeometryRandom.createFractalNoise2(seed, 4, 0.5);
    const fractal3: (x: number, y: number, z: number) => number =
      AutoMovieGeometryRandom.createFractalNoise3(seed, 4, 0.5);
    const samplers: Record<string, [Sampler, number]> = {
      noise2: [(p: readonly number[]): number => noise2(p[0]!, p[1]!), 2],
      noise3: [(p: readonly number[]): number => noise3(p[0]!, p[1]!, p[2]!), 3],
      fractal2: [(p: readonly number[]): number => fractal2(p[0]!, p[1]!), 2],
      fractal3: [
        (p: readonly number[]): number => fractal3(p[0]!, p[1]!, p[2]!),
        3,
      ],
    };
    const rng: () => number = makeRng(4058);
    function point(dimension: number, half: number): number[] {
      return Array.from(
        { length: dimension },
        (): number => (rng() * 2 - 1) * half,
      );
    }
    function everySampler(
      test: (sample: Sampler, dimension: number) => boolean,
    ): boolean {
      return Object.values(samplers).every(
        ([sample, dimension]: [Sampler, number]) => test(sample, dimension),
      );
    }

    // 4 and 6. A 1e-6 step in a seeded direction from each point, or across
    // the zero plane of every axis, changes the value by under 1e-4.
    function continuous(
      sample: Sampler,
      dimension: number,
      from: () => number[],
    ): boolean {
      return Array.from({ length: 1_000 }).every((): boolean => {
        const p: number[] = from();
        const d: number[] = point(dimension, 1);
        const length: number = Math.hypot(...d);
        const q: number[] = p.map(
          (value: number, axis: number): number =>
            value + (1e-6 * d[axis]!) / length,
        );
        return Math.abs(sample(q) - sample(p)) < 1e-4;
      });
    }
    function inRange(value: number): boolean {
      return value >= -1 && value <= 1;
    }

    assert.deepEqual(
      namedFacts([
        [
          "repeats",
          (): boolean =>
            everySampler((sample: Sampler, dimension: number): boolean => {
              const p: number[] = point(dimension, 100);
              return sample(p) === sample([...p]);
            }) &&
            AutoMovieGeometryRandom.createGradientNoise2(seed)(3.25, -7.5) ===
              noise2(3.25, -7.5) &&
            AutoMovieGeometryRandom.createFractalNoise3(seed, 4, 0.5)(
              1.5,
              2.25,
              -0.75,
            ) === fractal3(1.5, 2.25, -0.75),
        ],
        [
          "seedChanges",
          (): boolean => {
            const others: [Sampler, Sampler][] = [
              [
                (p: readonly number[]): number => noise2(p[0]!, p[1]!),
                (
                  (n: (x: number, y: number) => number) =>
                  (p: readonly number[]): number =>
                    n(p[0]!, p[1]!)
                )(AutoMovieGeometryRandom.createGradientNoise2(other)),
              ],
              [
                (p: readonly number[]): number => noise3(p[0]!, p[1]!, 0.5),
                (
                  (n: (x: number, y: number, z: number) => number) =>
                  (p: readonly number[]): number =>
                    n(p[0]!, p[1]!, 0.5)
                )(AutoMovieGeometryRandom.createGradientNoise3(other)),
              ],
            ];
            return others.every(([a, b]: [Sampler, Sampler]): boolean => {
              for (let i: number = 0; i < 16; ++i)
                for (let j: number = 0; j < 16; ++j) {
                  const p: number[] = [i + 0.37, j + 0.61];
                  if (a(p) === b(p)) return false;
                }
              return true;
            });
          },
        ],
        [
          "bounded",
          (): boolean =>
            everySampler((sample: Sampler, dimension: number): boolean =>
              Array.from({ length: 10_000 }).every((): boolean =>
                inRange(sample(point(dimension, 1_000))),
              ),
            ),
        ],
        [
          "zeroOnLattice",
          (): boolean =>
            Array.from({ length: 1_000 }).every((): boolean => {
              const [x, y, z]: number[] = point(3, 1_000).map(Math.round);
              return noise2(x!, y!) === 0 && noise3(x!, y!, z!) === 0;
            }),
        ],
        [
          "continuous",
          (): boolean =>
            everySampler((sample: Sampler, dimension: number): boolean =>
              continuous(sample, dimension, (): number[] =>
                point(dimension, 1_000),
              ),
            ),
        ],
        [
          "aperiodic",
          (): boolean =>
            everySampler((sample: Sampler, dimension: number): boolean => {
              let total: number = 0;
              for (let k: number = 0; k < 64; ++k) {
                const p: number[] = [0.5 + 3 * k, 0.3, 0.7].slice(0, dimension);
                const q: number[] = [p[0]! + 256, ...p.slice(1)];
                total += Math.abs(sample(q) - sample(p));
              }
              return total / 64 > 0.1;
            }),
        ],
        [
          "negative",
          (): boolean =>
            everySampler(
              (sample: Sampler, dimension: number): boolean =>
                Array.from({ length: 1_000 }).every((): boolean =>
                  inRange(sample(point(dimension, 50))),
                ) &&
                continuous(sample, dimension, (): number[] => {
                  // A point within 1e-6 of every zero plane, so the seeded step
                  // crosses each plane in about half of the draws.
                  return point(dimension, 1e-6);
                }),
            ),
        ],
        [
          "refusals",
          (): boolean => {
            const b2: number = AutoMovieGeometryRandom.GRADIENT_NOISE_2_BOUND;
            const b3: number = AutoMovieGeometryRandom.GRADIENT_NOISE_3_BOUND;
            return (
              b2 === 2 ** 25 &&
              b3 === 2 ** 16 &&
              throwsError(() => noise2(0, Infinity), "y") &&
              throwsError(() => noise3(0, 0, -Infinity), "z") &&
              Math.abs(noise2(b2, -b2)) <= 1 &&
              throwsError(() => noise2(b2 + 1, 0), ["x", String(b2)]) &&
              throwsError(() => noise2(0, -b2 - 1), ["y", String(b2)]) &&
              Math.abs(noise3(b3, -b3, b3)) <= 1 &&
              throwsError(() => noise3(b3 + 1, 0, 0), ["x", String(b3)]) &&
              throwsError(() => noise3(0, -b3 - 1, 0), ["y", String(b3)]) &&
              throwsError(() => noise3(0, 0, b3 + 1), ["z", String(b3)]) &&
              Math.abs(fractal2(b2 / 8, -b2 / 8)) <= 1 &&
              throwsError(() => fractal2(b2 / 8 + 1 / 8, 0), ["x", String(b2)]) &&
              Math.abs(fractal3(b3 / 8, -b3 / 8, b3 / 8)) <= 1 &&
              throwsError(
                () => fractal3(0, 0, b3 / 8 + 1 / 8),
                ["z", String(b3)],
              ) &&
              throwsError(
                () => AutoMovieGeometryRandom.createFractalNoise2(seed, 0, 0.5),
                ["octaves"],
              ) &&
              throwsError(
                () => AutoMovieGeometryRandom.createFractalNoise2(seed, 4, 0),
                ["roughness"],
              ) &&
              throwsError(
                () => AutoMovieGeometryRandom.createFractalNoise3(seed, 4, 1),
                ["roughness"],
              ) &&
              throwsError(
                () => AutoMovieGeometryRandom.createFractalNoise2(seed, -1, 0.5),
                ["octaves"],
              ) &&
              throwsError(
                () => AutoMovieGeometryRandom.createFractalNoise3(seed, 1.5, 0.5),
                ["octaves"],
              ) &&
              throwsError(
                () => AutoMovieGeometryRandom.createFractalNoise2(seed, 2, -0.1),
                ["roughness"],
              ) &&
              throwsError(
                () => AutoMovieGeometryRandom.createGradientNoise2(seed)(Number.MAX_VALUE, 0),
                ["x"],
              ) &&
              throwsError(
                () => AutoMovieGeometryRandom.createGradientNoise3(seed)(0, -Number.MAX_VALUE, 0),
                ["y"],
              )
            );
          },
        ],
      ]),
      {
        repeats: true,
        seedChanges: true,
        bounded: true,
        zeroOnLattice: true,
        continuous: true,
        aperiodic: true,
        negative: true,
        refusals: true,
      },
      "gradient noise is a bounded, smooth, aperiodic function of its seed",
    );
  });

  test("matches the published vectors and keeps random streams seekable", (): void => {
    function hex(words: number[]): string[] {
      return words.map((word: number): string =>
        word.toString(16).padStart(8, "0"),
      );
    }
    assert.deepEqual(
      hex(AutoMovieGeometryRandom.philox4x32([0, 0, 0, 0], [0, 0])),
      ["6627e8d5", "e169c58d", "bc57ac4c", "9b00dbd8"],
      "Philox4x32-10 zero vector",
    );
    assert.deepEqual(
      hex(
        AutoMovieGeometryRandom.philox4x32(
          [0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff],
          [0xffffffff, 0xffffffff],
        ),
      ),
      ["408f276d", "41c83b0e", "a20bc7c6", "6d5451fd"],
      "Philox4x32-10 all-ones vector",
    );
    assert.deepEqual(
      hex(
        AutoMovieGeometryRandom.philox4x32(
          [0x243f6a88, 0x85a308d3, 0x13198a2e, 0x03707344],
          [0xa4093822, 0x299f31d0],
        ),
      ),
      ["d16cfe09", "94fdcceb", "5001e420", "24126ea1"],
      "Philox4x32-10 pi vector",
    );

    const encoder: TextEncoder = new TextEncoder();
    assert.deepEqual(
      ["", "a", "foobar"].map((text: string): string =>
        AutoMovieGeometryRandom.hashFnv1a64(encoder.encode(text)),
      ),
      ["cbf29ce484222325", "af63dc4c8601ec8c", "85944171f73967e8"],
      "FNV-1a 64 reference hashes",
    );

    const random: ReturnType<typeof AutoMovieGeometryRandom.createRandom> =
      AutoMovieGeometryRandom.createRandom(
        AutoMovieGeometryRandom.deriveSeed("film", "noise"),
      );
    const indices: readonly number[] = [0, 1, 2, 3, 4, 2 ** 32, 2 ** 40];
    const forward: number[] = indices.map(random.float);
    const backward: number[] = [...indices]
      .reverse()
      .map(random.float)
      .reverse();
    assert.deepEqual(backward, forward, "order-free values");
    assert.ok(
      forward.every((value: number): boolean => value >= 0 && value < 1) &&
        new Set(forward).size === forward.length,
      "unit interval",
    );

    assert.equal(
      new Set([
        AutoMovieGeometryRandom.deriveSeed("film", "ab", "c"),
        AutoMovieGeometryRandom.deriveSeed("film", "a", "bc"),
        AutoMovieGeometryRandom.deriveSeed("film", "a", "b"),
        AutoMovieGeometryRandom.deriveSeed("other", "a", "b"),
      ]).size,
      4,
      "id boundaries and every id matter",
    );
    const left: ReturnType<typeof random.stream> = random.stream("left");
    const right: ReturnType<typeof random.stream> = random.stream("right");
    assert.notEqual(left.uint32(0), right.uint32(0), "keyed streams differ");
    assert.equal(left.seed, random.stream("left").seed, "child seed repeats");
    assert.equal(
      left.uint32(7),
      random.stream("left").uint32(7),
      "child value repeats",
    );
  });

  test("derives a seed by hashing each UTF-8 field with a 0xff separator", (): void => {
    // The seed-only bytes are 0x73 ("s") and the 0xff separator. The literal
    // digests below were computed independently by 64-bit FNV-1a over the
    // complete UTF-8 fields with one separator per field.
    assert.equal(
      AutoMovieGeometryRandom.deriveSeed("s"),
      AutoMovieGeometryRandom.hashFnv1a64([0x73, 0xff]),
      "a seed with no id",
    );
    assert.equal(
      AutoMovieGeometryRandom.deriveSeed("film", "hero"),
      AutoMovieGeometryRandom.deriveSeed("film", "hero"),
      "the same inputs repeat",
    );
    assert.equal(
      AutoMovieGeometryRandom.deriveSeed("a".repeat(262144), "shot"),
      "73181c4b6b51e1fb",
      "a large UTF-8 field preserves its digest",
    );
    assert.equal(
      AutoMovieGeometryRandom.deriveSeed(
        "x".repeat(4095) + "\u{1f3ac}\ud800",
        "집",
        "",
      ),
      "2a5ff8a49e4c8534",
      "a supplementary character stays paired across chunks and a lone surrogate encodes as replacement",
    );
    assert.equal(
      AutoMovieGeometryRandom.deriveSeed("", ""),
      "0a99c907b6f64763",
      "both empty fields retain their separators",
    );
  });

  test("derives exact 52-bit numeric seeds from the leading thirteen hex digits", (): void => {
    const limit: number = 4503599627370496; // 2^52
    const samples: readonly (readonly [number, readonly string[]])[] = [
      [0, []],
      [0, ["a", "bc"]],
      [0, ["ab", "c"]],
      [-17, ["shot", "take-1"]],
      [9007199254740991, ["frame", "0"]],
    ];
    const seen: Set<number> = new Set();
    for (const [seed, ids] of samples) {
      const value: number = AutoMovieGeometryRandom.deriveNumericSeed(seed, ...ids);
      assert.ok(Number.isSafeInteger(value) && value >= 0 && value < limit);
      assert.equal(
        value,
        Number.parseInt(
          AutoMovieGeometryRandom.deriveSeed(String(seed), ...ids).slice(0, 13),
          16,
        ),
      );
      seen.add(value);
    }
    assert.equal(seen.size, samples.length);
  });
});
