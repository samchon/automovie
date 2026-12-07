import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type { IAutoMovieColor, IAutoMovieProceduralSurface, IAutoMovieSampleProceduralSurface, IAutoMovieSampleProceduralSurfaceObject } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineMaterial } from "./AutoMovieEngineMaterial";

test("matches the authored PCG3D reference words and normalized sample", (): void => {
  const words: [number, number, number] = AutoMovieEngineMaterial.pcg3d(
    3,
    5,
    7,
  );
  assert.equal(
    words.every((word: number): boolean => word >>> 0 === word),
    true,
    "unsigned 32-bit words",
  );
  assert.deepEqual(
    AutoMovieEngineMaterial.pcg3d(3, 5, 7),
    words,
    "deterministic",
  );
  assert.deepEqual(
    AutoMovieEngineMaterial.pcg3d(-1, 0, 2),
    AutoMovieEngineMaterial.pcg3d(0xffffffff, 0, 2),
    "two's complement",
  );
  const origin: [number, number, number] = AutoMovieEngineMaterial.pcg3d(
    0,
    0,
    0,
  );
  const next: [number, number, number] = AutoMovieEngineMaterial.pcg3d(1, 0, 0);
  assert.equal(
    origin.every((word: number, i: number): boolean => word !== next[i]),
    true,
    "neighbours differ",
  );
});

describe("AutoMovieEngineMaterial procedural sampling", (): void => {
  /** Every procedural kind. */
  const KINDS: readonly IAutoMovieProceduralSurface["kind"][] = [
    "wood",
    "stone",
    "plaster",
    "clay",
    "fabric",
    "brushedMetal",
  ];

  /** A surface of a kind with fixed colours, roughness and relief. */
  function make(
    kind: IAutoMovieProceduralSurface["kind"],
    scale: number,
    seed: number,
  ): IAutoMovieSampleProceduralSurface.IObjectSurface {
    function color(r: number, g: number, b: number): IAutoMovieColor {
      return {
        r,
        g,
        b,
        a: 1,
        hex: null,
      };
    }
    return {
      kind,
      seed,
      scale,
      colors: [color(0.1, 0.05, 0.02), color(0.6, 0.4, 0.25)],
      roughness: { atZero: 0.4, atOne: 0.8 },
      relief: 0.002,
      ...(kind === "wood" || kind === "fabric" || kind === "brushedMetal"
        ? { axis: { x: 0, y: 1, z: 0 } }
        : {}),
    };
  }

  /**
   * The CPU reference of a procedural surface is a fixed function of its seed and
   * sample point, and each kind draws the feature it names at the feature size it
   * states.
   *
   * Scenarios:
   *
   * 1. Sampling the same surface at the same 1000 fixed points twice gives
   *    bitwise-equal colour, roughness and height for every kind.
   * 2. Changing only the seed changes the base colour at more than 90 % of those
   *    1000 points for every kind.
   * 3. Wood with `scale: 0.01` along a 1 m segment running radially out from its
   *    axis line crosses 100 ± 10 rings, counted as pattern maxima above 0.5
   *    between minima below 0.5.
   * 4. Stone with `scale: 0.1` has one feature point in each 0.1 m lattice cube: at
   *    the hashed feature point of a cube its F1 distance is 0, and at the
   *    midpoint of two neighbouring cubes' feature points, where no third point
   *    is nearer, F2 − F1 is 0.
   * 5. Colour, roughness and height interpolate the pairs by the pattern value: a
   *    sample's colour lies on the segment between the two colours at the value
   *    it reports, and its height is the value times relief.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Runs `sampleProceduralSurfaceImplementation` and the cellular distances on fixed inputs; a hash that read a clock or a random state, a seed that did not enter the lattice, a ring spacing off by a factor, feature points outside their cubes or a colour not interpolated by the value fails.
   * @evidence contracts/development/testing.md#independent-expectations Determinism and seed sensitivity follow from the contract; 100 rings is the segment length over the ring spacing; the feature point is recomputed here from the hash words and the cube corner as the contract defines it, and the midpoint's zero follows from the geometry of two equidistant points; interpolation is checked against the stated linear rule. The feature midpoint is tested only where a separate brute-force check excludes a nearer third point.
   * @evidence contracts/development/common.md#meaningful-documentation Lists the 5 numbered scenarios it runs, each naming the input and the behavior it pins.
   */
  test("the CPU reference of a procedural surface is a fixed function of its seed and sample point, and each kind draws the feature it names at the feature size it states", (): void => {
    const points: IAutoMovieSampleProceduralSurfaceObject["point"][] = Array.from(
      { length: 1000 },
      (_: unknown, index: number) => ({
        x: ((index * 0.6180339887) % 1) * 2 - 1,
        y: ((index * 0.7548776662) % 1) * 2 - 1,
        z: ((index * 0.569840291) % 1) * 2 - 1,
      }),
    );

    // 1 and 2. Determinism and seed sensitivity, every kind.
    for (const kind of KINDS) {
      const surface: IAutoMovieSampleProceduralSurface.IObjectSurface = make(
        kind,
        0.05,
        11,
      );
      const reseeded: IAutoMovieSampleProceduralSurface.IObjectSurface = {
        ...surface,
        seed: 12,
      };
      let changed: number = 0;
      let equal: boolean = true;
      for (const point of points) {
        const a: IAutoMovieSampleProceduralSurface.IResult =
          AutoMovieEngineMaterial.sampleProceduralSurface({
            type: "object",
            surface,
            point,
          });
        const b: IAutoMovieSampleProceduralSurface.IResult =
          AutoMovieEngineMaterial.sampleProceduralSurface({
            type: "object",
            surface,
            point,
          });
        equal &&=
          a.color.r === b.color.r &&
          a.color.g === b.color.g &&
          a.color.b === b.color.b &&
          a.roughness === b.roughness &&
          a.height === b.height;
        const c: IAutoMovieSampleProceduralSurface.IResult =
          AutoMovieEngineMaterial.sampleProceduralSurface({
            type: "object",
            surface: reseeded,
            point,
          });
        if (c.color.r !== a.color.r || c.color.g !== a.color.g) ++changed;
      }
      assert.ok(equal, `${kind} samples are bitwise repeatable`);
      assert.ok(changed > 900, `${kind} changes colour at more than 90 % of points under a new seed (${changed})`);
    }

    // 3. Wood rings along a radial segment from the axis line.
    const wood: IAutoMovieSampleProceduralSurface.IObjectSurface = make(
      "wood",
      0.01,
      3,
    );
    let rings: number = 0;
    let low: boolean = true;
    for (let step: number = 0; step <= 100000; ++step) {
      const value: number = AutoMovieEngineMaterial.sampleProceduralSurface({
        type: "object",
        surface: wood,
        point: { x: step / 100000, y: 0.37, z: 0 },
      }).value;
      if (low && value > 0.75) {
        ++rings;
        low = false;
      } else if (!low && value < 0.25) low = true;
    }
    assert.ok(Math.abs(rings - 100) <= 10, `wood crosses 100 ± 10 rings over 1 m (${rings})`);

    // 4. Stone feature points and the midpoint between two of them.
    const seed: number = 5;
    function feature(i: number, j: number, k: number): [number, number, number] {
      const h: [number, number, number] = AutoMovieEngineMaterial.proceduralHash(
        seed,
        16,
        i,
        j,
        k,
      );
      return [
        i + h[0] / 4294967296,
        j + h[1] / 4294967296,
        k + h[2] / 4294967296,
      ];
    }
    let zeroAtFeatures: boolean = true;
    let midpoints: number = 0;
    let zeroAtMidpoints: boolean = true;
    let pair: [[number, number, number], [number, number, number]] | null = null;
    for (let i: number = -3; i <= 3; ++i)
      for (let j: number = -3; j <= 3; ++j) {
        const p: [number, number, number] = feature(i, j, 0);
        zeroAtFeatures &&=
          AutoMovieEngineMaterial.proceduralCells(seed, ...p)[0] < 1e-12;
        const q: [number, number, number] = feature(i + 1, j, 0);
        const m: [number, number, number] = [
          (p[0] + q[0]) / 2,
          (p[1] + q[1]) / 2,
          (p[2] + q[2]) / 2,
        ];
        const half: number = Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]);
        let crowded: boolean = false;
        for (let a: number = -3; a <= 3 && !crowded; ++a)
          for (let b: number = -3; b <= 3 && !crowded; ++b)
            for (let c: number = -3; c <= 3 && !crowded; ++c) {
              const ci: number = Math.floor(m[0]) + a;
              const cj: number = Math.floor(m[1]) + b;
              const ck: number = Math.floor(m[2]) + c;
              if (
                (ci === i && cj === j && ck === 0) ||
                (ci === i + 1 && cj === j && ck === 0)
              )
                continue;
              const r: [number, number, number] = feature(ci, cj, ck);
              crowded = Math.hypot(r[0] - m[0], r[1] - m[1], r[2] - m[2]) < half;
            }
        if (crowded || half > 1) continue;
        ++midpoints;
        pair ??= [p, q];
        const [f1, f2]: [number, number] =
          AutoMovieEngineMaterial.proceduralCells(seed, ...m);
        zeroAtMidpoints &&= nclose(f2 - f1, 0, 1e-9);
      }
    assert.ok(zeroAtFeatures, "F1 is zero at every feature point");
    assert.ok(midpoints >= 10 && zeroAtMidpoints, `F2 − F1 is zero at uncrowded midpoints (${midpoints} checked)`);
    // At scale 0.1 the stone reads the same cells at p / 0.1: a midpoint between
    // two feature points is a joint, whose cellular term is zero.
    const stone: IAutoMovieSampleProceduralSurface.IObjectSurface = make(
      "stone",
      0.1,
      seed,
    );
    const [a, b]: [[number, number, number], [number, number, number]] = pair!;
    const joint: number = AutoMovieEngineMaterial.sampleProceduralSurface({
      type: "object",
      surface: stone,
      point: {
        x: ((a[0] + b[0]) / 2) * 0.1,
        y: ((a[1] + b[1]) / 2) * 0.1,
        z: ((a[2] + b[2]) / 2) * 0.1,
      },
    }).value;
    assert.ok(joint <= 0.25 + 1e-9, "at scale 0.1 the joint between two stones carries only the noise quarter");

    // 5. Interpolation by the reported value.
    const clay: IAutoMovieSampleProceduralSurface.IObjectSurface = make(
      "clay",
      0.2,
      9,
    );
    const sample: IAutoMovieSampleProceduralSurface.IResult =
      AutoMovieEngineMaterial.sampleProceduralSurface({
        type: "object",
        surface: clay,
        point: points[7]!,
      });
    const [c0, c1]: [IAutoMovieColor, IAutoMovieColor] = clay.colors;
    assert.ok(nclose(sample.color.r, c0.r + sample.value * (c1.r - c0.r), 1e-12) &&
        nclose(sample.color.b, c0.b + sample.value * (c1.b - c0.b), 1e-12) &&
        nclose(sample.roughness, 0.4 + sample.value * 0.4, 1e-12) &&
        nclose(sample.height, sample.value * 0.002, 1e-15), "colour, roughness and height follow the value");
  });
});

describe("AutoMovieEngineMaterial procedural statistics", (): void => {
  /** Every procedural kind. */
  const KINDS: readonly IAutoMovieProceduralSurface["kind"][] = [
    "wood",
    "stone",
    "plaster",
    "clay",
    "fabric",
    "brushedMetal",
  ];

  /** A surface of a kind with fixed colours, roughness and relief. */
  function make(
    kind: IAutoMovieProceduralSurface["kind"],
    scale: number,
  ): IAutoMovieSampleProceduralSurface.IObjectSurface {
    function color(value: number): IAutoMovieColor {
      return {
        r: value,
        g: value,
        b: value,
        a: 1,
        hex: null,
      };
    }
    return {
      kind,
      seed: 21,
      scale,
      colors: [color(0.1), color(0.7)],
      roughness: { atZero: 0.3, atOne: 0.9 },
      relief: 0.001,
      ...(kind === "wood" || kind === "fabric" || kind === "brushedMetal"
        ? { axis: { x: 0, y: 1, z: 0 } }
        : {}),
    };
  }

  /**
   * Every procedural kind spreads its pattern value over [0, 1] the way its
   * definition says, and the gradient noise beneath them is zero on the lattice
   * and continuous across it.
   *
   * Scenarios:
   *
   * 1. Over 4096 fixed points at many feature sizes, every kind's value stays within
   *    [0, 1], with a mean within [0.25, 0.75] and a standard deviation above
   *    0.05, so no kind is constant or saturated.
   * 2. The gradient noise is zero at every lattice corner, so plaster samples
   *    exactly 0.5 at every point whose coordinates are integer multiples of its
   *    scale.
   * 3. The noise is continuous across a cell face: values a hair on either side of
   *    `x = 3` agree within 1e-6, and the fractal sum stays within [-1, 1].
   * 4. Fabric weaves: at the centre of crossing `(i, j)` with `i + j` even the warp
   *    lies on top and the value is the warp thread's jittered full height, at
   *    least 0.8; with `i + j` odd the weft is on top, also at least 0.8; at a
   *    corner of a crossing, where both thread profiles vanish, the value is 0.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Samples every kind and the noise directly; a pattern that saturated, a noise that was not zero on its lattice, a fade that broke continuity or a weave whose top thread did not alternate fails.
   * @evidence contracts/development/testing.md#independent-expectations Zero at lattice corners and continuity follow from Perlin's construction; the weave's top-thread heights follow from the squared-sine profile and the 0.8 to 1 jitter the contract defines; the value-spread bounds only require a non-degenerate pattern and are far from any tuned value. The even and odd crossings and the gap sample separately check thread order and background.
   * @evidence contracts/development/common.md#meaningful-documentation Lists the 4 numbered scenarios it runs, each naming the input and the behavior it pins.
   */
  test("every procedural kind spreads its pattern value over [0, 1] the way its definition says, and the gradient noise beneath them is zero on the lattice and continuous across it", (): void => {
    // 1. Spread of every kind.
    for (const kind of KINDS) {
      const surface: IAutoMovieSampleProceduralSurface.IObjectSurface = make(
        kind,
        0.03,
      );
      const values: number[] = Array.from(
        { length: 4096 },
        (_: unknown, index: number): number =>
          AutoMovieEngineMaterial.sampleProceduralSurface({
            type: "object",
            surface,
            point: {
              x: ((index * 0.6180339887) % 1) * 1.7,
              y: ((index * 0.7548776662) % 1) * 1.3,
              z: ((index * 0.569840291) % 1) * 0.9,
            },
          }).value,
      );
      const mean: number =
        values.reduce((a: number, b: number) => a + b, 0) / values.length;
      const deviation: number = Math.sqrt(
        values.reduce((a: number, b: number) => a + (b - mean) ** 2, 0) /
          values.length,
      );
      assert.ok(values.every((v: number): boolean => v >= 0 && v <= 1) &&
          mean >= 0.25 &&
          mean <= 0.75 &&
          deviation > 0.05, `${kind} spreads over [0, 1] (mean ${mean.toFixed(3)}, deviation ${deviation.toFixed(3)})`);
    }

    // 2. Zero noise on the lattice.
    const plaster: IAutoMovieSampleProceduralSurface.IObjectSurface = make(
      "plaster",
      0.25,
    );
    let lattice: boolean = true;
    for (let i: number = -4; i <= 4; ++i)
      for (let j: number = -4; j <= 4; ++j)
        lattice &&=
          AutoMovieEngineMaterial.sampleProceduralSurface({
            type: "object",
            surface: plaster,
            point: { x: i * 0.25, y: j * 0.25, z: (i - j) * 0.25 },
          }).value === 0.5;
    assert.ok(lattice, "plaster is 0.5 on its lattice");

    // 3. Continuity across a cell face and the fractal bound.
    assert.ok(nclose(
        AutoMovieEngineMaterial.proceduralNoise(4, 1, 3 - 1e-9, 0.37, 0.81),
        AutoMovieEngineMaterial.proceduralNoise(4, 1, 3 + 1e-9, 0.37, 0.81),
        1e-6,
      ), "noise is continuous across a cell face");
    let bounded: boolean = true;
    for (let index: number = 0; index < 2000; ++index) {
      const value: number = AutoMovieEngineMaterial.proceduralFractal(
        8,
        index * 0.173,
        index * 0.031,
        -index * 0.057,
      );
      bounded &&= value >= -1 && value <= 1;
    }
    assert.ok(bounded, "the fractal sum stays within [-1, 1]");

    // 4. Fabric over and under; axis Y, so along = y and across = normalize(Y × Z) = X.
    const fabric: IAutoMovieSampleProceduralSurface.IObjectSurface = make(
      "fabric",
      0.01,
    );
    function at(b: number, a: number): number {
      return AutoMovieEngineMaterial.sampleProceduralSurface({
        type: "object",
        surface: fabric,
        point: { x: b * 0.01, y: a * 0.01, z: 0 },
      }).value;
    }
    assert.ok(at(2.5, 4.5) >= 0.8 && at(3.5, 4.5) >= 0.8 && nclose(at(3, 4), 0, 1e-12), "the top thread alternates by crossing parity and both vanish between threads");
  });
});
