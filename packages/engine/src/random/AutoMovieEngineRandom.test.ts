import { makeRng } from "../../../../tooling/test-runner/src/support/engine/makeRng";
import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineRandom } from "../index";
import { test_random_reference_vectors } from "./test_random_reference_vectors.test";

describe("AutoMovieEngineRandom", (): void => {
  test("uses only the low eight bits of each FNV-1a byte", (): void => {
    assert.equal(AutoMovieEngineRandom.hashFnv1a64([0x161]), "af63dc4c8601ec8c");
  });

  test("keeps seeded noise smooth, aperiodic and zero on the lattice", (): void => {
    /** One noise sampler, either dimension, taking a point as an array. */
    type Sampler = (point: readonly number[]) => number;

    const seed: string = AutoMovieEngineRandom.deriveSeed("noise", "a");
    const other: string = AutoMovieEngineRandom.deriveSeed("noise", "b");
    const noise2: (x: number, y: number) => number =
      AutoMovieEngineRandom.createGradientNoise2(seed);
    const noise3: (x: number, y: number, z: number) => number =
      AutoMovieEngineRandom.createGradientNoise3(seed);
    const fractal2: (x: number, y: number) => number =
      AutoMovieEngineRandom.createFractalNoise2(seed, 4, 0.5);
    const fractal3: (x: number, y: number, z: number) => number =
      AutoMovieEngineRandom.createFractalNoise3(seed, 4, 0.5);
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
            AutoMovieEngineRandom.createGradientNoise2(seed)(3.25, -7.5) ===
              noise2(3.25, -7.5) &&
            AutoMovieEngineRandom.createFractalNoise3(seed, 4, 0.5)(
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
                )(AutoMovieEngineRandom.createGradientNoise2(other)),
              ],
              [
                (p: readonly number[]): number => noise3(p[0]!, p[1]!, 0.5),
                (
                  (n: (x: number, y: number, z: number) => number) =>
                  (p: readonly number[]): number =>
                    n(p[0]!, p[1]!, 0.5)
                )(AutoMovieEngineRandom.createGradientNoise3(other)),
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
            const b2: number = AutoMovieEngineRandom.GRADIENT_NOISE_2_BOUND;
            const b3: number = AutoMovieEngineRandom.GRADIENT_NOISE_3_BOUND;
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
                () => AutoMovieEngineRandom.createFractalNoise2(seed, 0, 0.5),
                ["octaves"],
              ) &&
              throwsError(
                () => AutoMovieEngineRandom.createFractalNoise2(seed, 4, 0),
                ["roughness"],
              ) &&
              throwsError(
                () => AutoMovieEngineRandom.createFractalNoise3(seed, 4, 1),
                ["roughness"],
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

  test(
    "matches the published vectors and keeps random streams seekable",
    test_random_reference_vectors,
  );
});
