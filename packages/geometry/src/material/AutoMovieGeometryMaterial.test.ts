import assert from "node:assert/strict";
import { nclose, ulps } from "@automovie/config";
import type { IAutoMovieColor, IAutoMovieMaterialWear, IAutoMovieProceduralPattern, IAutoMovieSampleProceduralSurface, IAutoMovieSampleProceduralSurfaceObject, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { countMath } from "../internal/test/material/countMath";
import { proceduralOracle } from "../internal/test/material/proceduralOracle";
import { AutoMovieGeometryMaterial } from "./AutoMovieGeometryMaterial";
import { AutoMovieGeometryProceduralPattern } from "./AutoMovieGeometryProceduralPattern";

const AXIS: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FRACTAL: IAutoMovieProceduralPattern.IFractal = { layer: 1, octaves: 4, lacunarity: 2, gain: 0.5 };

/** The patterns the builders give, by the material they were made for. */
const PATTERNS = {
  wood: AutoMovieGeometryProceduralPattern.rings({ ...FRACTAL, axis: AXIS, amplitude: 0.3, wander: 4 }),
  stone: AutoMovieGeometryProceduralPattern.joints({ ...FRACTAL, layer: 16, share: 0.25 }),
  plaster: AutoMovieGeometryProceduralPattern.fractal(FRACTAL),
  fabric: AutoMovieGeometryProceduralPattern.weave({ axis: AXIS, jitter: 0.2, layer: 32 }),
  brushedMetal: AutoMovieGeometryProceduralPattern.fractal({ ...FRACTAL, stretch: { axis: AXIS, ratio: 100 } }),
} satisfies Record<string, IAutoMovieProceduralPattern>;
type Kind = keyof typeof PATTERNS;
const KINDS = Object.keys(PATTERNS) as Kind[];

/**
 * The words of PCG3D as Jarzynski and Olano define it, worked out apart from the
 * code in whole numbers without a 32-bit limit and taken modulo 2^32.
 */
test.each([
  [[0, 0, 0], [2_611_992_518, 2_833_812_075, 1_058_359_340]],
  [[3, 5, 7], [1_296_689_015, 107_950_247, 644_781_372]],
  [[0xffffffff, 0, 2], [569_773_904, 1_133_984_469, 2_996_579_072]],
  // Two's complement: -1 is the word 0xffffffff.
  [[-1, 0, 2], [569_773_904, 1_133_984_469, 2_996_579_072]],
] as const)("PCG3D turns %j into the words of its definition", ([x, y, z], words): void => {
  assert.deepEqual(AutoMovieGeometryMaterial.pcg3d(x, y, z), words);
});

test("the noise rises from each lattice corner along two of the three axes, as Perlin's twelve gradients do", (): void => {
  // Near a corner only its own gradient counts: the others are faded by 10 h³.
  const h: number = 1e-4;
  const kinds: Set<string> = new Set();
  for (let i: number = -4; i <= 4; ++i)
    for (let j: number = -4; j <= 4; ++j) {
      const corner: readonly number[] = [i, j, i * j];
      const slopes: readonly number[] = [0, 1, 2].map((axis: number): number => {
        const [x, y, z] = corner.map((own: number, k: number): number => own + (k === axis ? h : 0));
        return AutoMovieGeometryMaterial.proceduralNoise(4, 1, x!, y!, z!) / h;
      });
      const gradient: readonly number[] = slopes.map((slope: number): number => Math.round(slope));
      for (const [axis, slope] of slopes.entries()) assert.ok(Math.abs(slope - gradient[axis]!) < 1e-6, `${slope} at ${corner}`);
      assert.equal(gradient.reduce((sum: number, own: number): number => sum + own * own, 0), 2);
      kinds.add(gradient.join());
    }
  assert.ok(kinds.size > 6, `${kinds.size} gradients at 81 corners`);
});

describe("AutoMovieGeometryMaterial procedural sampling", (): void => {
  /** A surface of a kind with fixed colours, roughness and relief. */
  function make(
    kind: Kind,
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
      pattern: PATTERNS[kind],
      seed,
      scale,
      colors: [color(0.1, 0.05, 0.02), color(0.6, 0.4, 0.25)],
      roughness: { atZero: 0.4, atOne: 0.8 },
      relief: 0.002,
    };
  }

  const points: readonly IAutoMovieSampleProceduralSurfaceObject["point"][] = Array.from(
    { length: 1000 },
    (_: unknown, index: number) => ({
      x: ((index * 0.6180339887) % 1) * 2 - 1,
      y: ((index * 0.7548776662) % 1) * 2 - 1,
      z: ((index * 0.569840291) % 1) * 2 - 1,
    }),
  );

  test("every kind repeats its samples bitwise, and another seed changes the colour at more than 90 % of the points", (): void => {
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
          AutoMovieGeometryMaterial.sampleProceduralSurface({
            type: "object",
            surface,
            point,
          });
        const b: IAutoMovieSampleProceduralSurface.IResult =
          AutoMovieGeometryMaterial.sampleProceduralSurface({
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
          AutoMovieGeometryMaterial.sampleProceduralSurface({
            type: "object",
            surface: reseeded,
            point,
          });
        if (c.color.r !== a.color.r || c.color.g !== a.color.g) ++changed;
      }
      assert.ok(equal, `${kind} samples are bitwise repeatable`);
      assert.ok(changed > 900, `${kind} changes colour at more than 90 % of points under a new seed (${changed})`);
    }
  });

  /**
   * One metre straight out from the axis is 100 rings of 0.01 m. The noise lies in
   * [-1, 1] and moves a ring by 0.3 of it at most, so the way begins before the
   * first crest at a half ring, ends behind the hundredth, and no crest is added.
   */
  test("wood of 0.01 m has 100 rings along a metre from its axis", (): void => {
    const wood: IAutoMovieSampleProceduralSurface.IObjectSurface = make(
      "wood",
      0.01,
      3,
    );
    let rings: number = 0;
    let low: boolean = true;
    for (let step: number = 0; step <= 100000; ++step) {
      const value: number = AutoMovieGeometryMaterial.sampleProceduralSurface({
        type: "object",
        surface: wood,
        point: { x: step / 100000, y: 0.37, z: 0 },
      }).value;
      if (low && value > 0.75) {
        ++rings;
        low = false;
      } else if (!low && value < 0.25) low = true;
    }
    assert.equal(rings, 100);
  });

  /**
   * Stone has one feature point in each lattice cube. The nearest distance F1 is 0
   * at it, and F2 − F1 is 0 half way between those of two neighbouring cubes where
   * no third one is nearer.
   */
  test("stone has a point in each cube and a joint half way between two of them", (): void => {
    const seed: number = 5;
    function feature(i: number, j: number, k: number): [number, number, number] {
      const h: [number, number, number] = AutoMovieGeometryMaterial.proceduralHash(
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
          AutoMovieGeometryMaterial.proceduralCells(seed, 16, ...p)[0] < 1e-12;
        const q: [number, number, number] = feature(i + 1, j, 0);
        const m: [number, number, number] = [
          (p[0] + q[0]) / 2,
          (p[1] + q[1]) / 2,
          (p[2] + q[2]) / 2,
        ];
        const half: number = Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]);
        // A point nearer than one lattice unit lies in the cube of the midpoint or in one of its 26 neighbours.
        let crowded: boolean = half > 1;
        for (let a: number = -1; a <= 1 && !crowded; ++a)
          for (let b: number = -1; b <= 1 && !crowded; ++b)
            for (let c: number = -1; c <= 1 && !crowded; ++c) {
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
        if (crowded) continue;
        ++midpoints;
        pair ??= [p, q];
        const [f1, f2]: [number, number] =
          AutoMovieGeometryMaterial.proceduralCells(seed, 16, ...m);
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
    const joint: number = AutoMovieGeometryMaterial.sampleProceduralSurface({
      type: "object",
      surface: stone,
      point: {
        x: ((a[0] + b[0]) / 2) * 0.1,
        y: ((a[1] + b[1]) / 2) * 0.1,
        z: ((a[2] + b[2]) / 2) * 0.1,
      },
    }).value;
    assert.ok(joint <= 0.25 + 1e-9, "at scale 0.1 the joint between two stones carries only the noise quarter");
  });

  test("colour, roughness and height lie between their two ends by the reported value", (): void => {
    const clay: IAutoMovieSampleProceduralSurface.IObjectSurface = make(
      "plaster",
      0.2,
      9,
    );
    const sample: IAutoMovieSampleProceduralSurface.IResult =
      AutoMovieGeometryMaterial.sampleProceduralSurface({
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

describe("AutoMovieGeometryMaterial procedural nodes", (): void => {
  test("each node gives its value at the scaled point and the surface clamps the whole", (): void => {
    const read = (pattern: IAutoMovieProceduralPattern, point: [number, number, number] = [3, 4, 0]): number =>
      AutoMovieGeometryMaterial.proceduralPattern({ pattern, seed: 1, scale: 10 }, point);
    const x: IAutoMovieProceduralPattern = { type: "coordinate", direction: { x: 1, y: 0, z: 0 } };
    const y: IAutoMovieProceduralPattern = { type: "coordinate", direction: { x: 0, y: 1, z: 0 } };
    assert.ok(nclose(read({ type: "sum", of: [x, y] }), 0.7, 1e-12));
    assert.ok(nclose(read({ type: "product", of: [x, y] }), 0.12, 1e-12));
    assert.ok(nclose(read({ type: "length", of: [x, y] }), 0.5, 1e-12));
    assert.deepEqual([read({ type: "minimum", of: [x, y] }), read({ type: "maximum", of: [x, y] })], [0.3, 0.4]);
    assert.ok(nclose(read({ type: "sine", of: x }), Math.sin(0.3), 1e-12));
    assert.deepEqual([read({ type: "floor", of: x }, [19, 0, 0]), read({ type: "floor", of: x }, [9, 0, 0])], [1, 0]);
    assert.deepEqual([read({ type: "constant", value: -2 }), read({ type: "constant", value: 5 })], [0, 1]);
    const ramp: IAutoMovieProceduralPattern = { type: "ramp", of: x, keys: [{ at: 0.2, value: 1 }, { at: 0.4, value: 0 }, { at: 0.8, value: 0.5 }] };
    assert.deepEqual([[0, 0, 0], [3, 0, 0], [6, 0, 0], [90, 0, 0]].map((point): number => Math.round(read(ramp, point as [number, number, number]) * 1e9) / 1e9), [1, 0.5, 0.25, 0.5]);
  });

  test("a random node holds one number in a lattice cube and another in the next", (): void => {
    const pattern: IAutoMovieProceduralPattern = {
      type: "random",
      layer: 3,
      at: {
        x: { type: "coordinate", direction: { x: 1, y: 0, z: 0 } },
        y: { type: "constant", value: 0 },
        z: { type: "constant", value: 0 },
      },
    };
    const read = (x: number): number => AutoMovieGeometryMaterial.proceduralPattern({ pattern, seed: 1, scale: 1 }, [x, 0, 0]);
    assert.equal(read(0.1), read(0.9));
    assert.notEqual(read(0.1), read(1.1));
  });
});

describe("AutoMovieGeometryMaterial procedural statistics", (): void => {
  /** A surface of a kind with fixed colours, roughness and relief. */
  function make(
    kind: Kind,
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
      pattern: PATTERNS[kind],
      seed: 21,
      scale,
      colors: [color(0.1), color(0.7)],
      roughness: { atZero: 0.3, atOne: 0.9 },
      relief: 0.001,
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
          AutoMovieGeometryMaterial.sampleProceduralSurface({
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
          AutoMovieGeometryMaterial.sampleProceduralSurface({
            type: "object",
            surface: plaster,
            point: { x: i * 0.25, y: j * 0.25, z: (i - j) * 0.25 },
          }).value === 0.5;
    assert.ok(lattice, "plaster is 0.5 on its lattice");

    // 3. Continuity across a cell face and the fractal bound.
    assert.ok(nclose(
        AutoMovieGeometryMaterial.proceduralNoise(4, 1, 3 - 1e-9, 0.37, 0.81),
        AutoMovieGeometryMaterial.proceduralNoise(4, 1, 3 + 1e-9, 0.37, 0.81),
        1e-6,
      ), "noise is continuous across a cell face");
    let bounded: boolean = true;
    for (let index: number = 0; index < 2000; ++index) {
      const value: number = AutoMovieGeometryMaterial.proceduralFractal(
        8,
        FRACTAL,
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
      return AutoMovieGeometryMaterial.sampleProceduralSurface({
        type: "object",
        surface: fabric,
        point: { x: b * 0.01, y: a * 0.01, z: 0 },
      }).value;
    }
    assert.ok(at(2.5, 4.5) >= 0.8 && at(3.5, 4.5) >= 0.8 && nclose(at(3, 4), 0, 1e-12), "the top thread alternates by crossing parity and both vanish between threads");
  });

  test("proceduralHash, proceduralFrame, proceduralPieceOffset, and wearWeight hold across unrelated axes, coordinates, and scales", (): void => {
    const hA = AutoMovieGeometryMaterial.proceduralHash(1, 7, -4, 9, 12);
    const hB = AutoMovieGeometryMaterial.proceduralHash(1, 7, -4, 9, 12);
    const hC = AutoMovieGeometryMaterial.proceduralHash(2, 7, -4, 9, 12);
    assert.deepEqual(hA, hB);
    assert.notDeepEqual(hA, hC);

    for (const axis of [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0, y: 0, z: -5 },
      { x: 3, y: -4, z: 12 },
    ]) {
      const f = AutoMovieGeometryMaterial.proceduralFrame(axis);
      const len = (v: [number, number, number]): number =>
        Math.hypot(v[0], v[1], v[2]);
      const dot = (
        u: [number, number, number],
        v: [number, number, number],
      ): number => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      assert.ok(nclose(len(f.along), 1, 1e-12));
      assert.ok(nclose(len(f.across), 1, 1e-12));
      assert.ok(nclose(len(f.normal), 1, 1e-12));
      assert.ok(nclose(dot(f.along, f.across), 0, 1e-12));
      assert.ok(nclose(dot(f.along, f.normal), 0, 1e-12));
      assert.ok(nclose(dot(f.across, f.normal), 0, 1e-12));
    }

    const offA = AutoMovieGeometryMaterial.proceduralPieceOffset(5, "piece-a", 0.1);
    const offB = AutoMovieGeometryMaterial.proceduralPieceOffset(5, "piece-b", 0.1);
    assert.deepEqual(offA, AutoMovieGeometryMaterial.proceduralPieceOffset(5, "piece-a", 0.1));
    assert.notDeepEqual(offA, offB);

    const edgeLayer = {
      at: "convex" as const,
      color: { r: 0.6, g: 0.5, b: 0.4, a: 1, hex: null },
      roughness: 0.8,
      width: 0.05,
      amount: 1,
    };
    assert.equal(
      AutoMovieGeometryMaterial.wearWeight(edgeLayer, 0.06, 1, { x: 0.1, y: 0.2, z: 0.3 }),
      0,
    );
    const onEdge: number = AutoMovieGeometryMaterial.wearWeight(edgeLayer, 0, 1, { x: 0.1, y: 0.2, z: 0.3 });
    assert.ok(onEdge >= 0 && onEdge <= 1);
  });

  test("prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity", (): void => {
    const origImul = Math.imul;
    let imulCalls: number = 0;
    const countImul = <T>(fn: () => T): { value: T; calls: number } => {
      imulCalls = 0;
      Math.imul = ((a: number, b: number): number => {
        ++imulCalls;
        return origImul(a, b);
      }) as typeof Math.imul;
      try {
        return { value: fn(), calls: imulCalls };
      } finally {
        Math.imul = origImul;
      }
    };

    // 1. proceduralCells prunes far cells conservatively while matching unpruned 27-cell search bit-for-bit.
    const unprunedCells = (seed: number, layer: number, x: number, y: number, z: number): [number, number] => {
      const i = Math.floor(x);
      const j = Math.floor(y);
      const k = Math.floor(z);
      let f1 = Infinity;
      let f2 = Infinity;
      for (let di = -1; di <= 1; ++di)
        for (let dj = -1; dj <= 1; ++dj)
          for (let dk = -1; dk <= 1; ++dk) {
            const h = AutoMovieGeometryMaterial.proceduralHash(seed, layer, i + di, j + dj, k + dk);
            const d = Math.hypot(
              i + di + h[0] / 4294967296 - x,
              j + dj + h[1] / 4294967296 - y,
              k + dk + h[2] / 4294967296 - z,
            );
            if (d < f1) { f2 = f1; f1 = d; }
            else if (d < f2) f2 = d;
          }
      return [f1, f2];
    };
    let totalCellImuls: number = 0;
    const sampleCount: number = 64;
    for (let s: number = 0; s < sampleCount; ++s) {
      const x = ((s * 0.6180339887) % 1) * 4 - 2;
      const y = ((s * 0.7548776662) % 1) * 4 - 2;
      const z = ((s * 0.569840291) % 1) * 4 - 2;
      const expected = unprunedCells(7, 16, x, y, z);
      const measured = countImul(() => AutoMovieGeometryMaterial.proceduralCells(7, 16, x, y, z));
      totalCellImuls += measured.calls;
      assert.ok(Math.abs(measured.value[0] - expected[0]) <= 1e-14);
      assert.ok(Math.abs(measured.value[1] - expected[1]) <= 1e-14);
    }
    // At a binary64 binade boundary two nominal cells can share a rounded origin.
    for (const power of [52, 53, 54, 60])
      for (const sign of [-1, 1])
        for (const layer of [0, 1, 2, 16]) {
          const x = sign * 2 ** power;
          const expected = unprunedCells(7, layer, x, -0.125, 0.875);
          const result = AutoMovieGeometryMaterial.proceduralCells(7, layer, x, -0.125, 0.875);
          assert.ok(Math.abs(result[0] - expected[0]) <= 1e-14);
          assert.ok(Math.abs(result[1] - expected[1]) <= 1e-14);
        }
    // Unpruned 27-cell scan with hoisted key costs 28 * 9 = 252 imul/query.
    assert.ok(totalCellImuls < sampleCount * 28 * 9, `expected pruning below ${sampleCount * 252}, got ${totalCellImuls}`);

    // 2. proceduralNoise hoists the key hash once for all 8 corners (9 for the key and 7 per corner).
    const noiseRun = countImul(() => AutoMovieGeometryMaterial.proceduralNoise(4, 1, 1.3, -2.7, 0.4));
    assert.ok(noiseRun.calls <= 9 + 8 * 7, `expected <= 65 imuls for 8 corners + 1 key, got ${noiseRun.calls}`);
    assert.equal(AutoMovieGeometryMaterial.proceduralNoise(4, 1, 1.3, -2.7, 0.4), noiseRun.value);

    // 3. proceduralFractal handles zero octaves cleanly without NaN and preserves edit/undo parity.
    assert.equal(AutoMovieGeometryMaterial.proceduralFractal(1, { layer: 1, octaves: 0, lacunarity: 2, gain: 0.5 }, 0.5, 0.5, 0.5), 0);
    const fBase = AutoMovieGeometryMaterial.proceduralFractal(1, FRACTAL, 0.4, 0.5, 0.6);
    const fEdit = AutoMovieGeometryMaterial.proceduralFractal(1, { ...FRACTAL, octaves: 2 }, 0.4, 0.5, 0.6);
    const fUndo = AutoMovieGeometryMaterial.proceduralFractal(1, FRACTAL, 0.4, 0.5, 0.6);
    assert.notEqual(fEdit, fBase);
    assert.equal(fUndo, fBase);

    // 4. proceduralFrame stays finite and orthonormal at extreme binary64 scales.
    for (const s of [1e-200, 1e200, 1e308]) {
      const fr = AutoMovieGeometryMaterial.proceduralFrame({ x: s, y: s, z: s });
      for (const vec of [fr.along, fr.across, fr.normal]) {
        assert.ok(vec.every(Number.isFinite));
        assert.ok(Math.abs(Math.hypot(vec[0], vec[1], vec[2]) - 1) <= 1e-12);
      }
    }

    // 5. proceduralPattern short-circuits zero product, shares repeated cells once, and handles min/max/ramp cleanly.
    const zeroProd: IAutoMovieProceduralPattern = {
      type: "product",
      of: [{ type: "constant", value: 0 }, PATTERNS.stone],
    };
    const zeroRun = countImul(() =>
      AutoMovieGeometryMaterial.proceduralPattern({ pattern: zeroProd, seed: 5, scale: 1 }, [0.3, 0.4, 0.5]),
    );
    assert.equal(zeroRun.value, 0);
    assert.equal(zeroRun.calls, 0);

    const posProd: IAutoMovieProceduralPattern = {
      type: "product",
      of: [{ type: "constant", value: 1 }, PATTERNS.stone],
    };
    const posRun = countImul(() =>
      AutoMovieGeometryMaterial.proceduralPattern({ pattern: posProd, seed: 5, scale: 1 }, [0.3, 0.4, 0.5]),
    );
    assert.ok(posRun.calls > 0);

    const agg: IAutoMovieProceduralPattern = {
      type: "ramp",
      of: {
        type: "minimum",
        of: [
          { type: "maximum", of: [{ type: "constant", value: 0.2 }, { type: "constant", value: 0.6 }] },
          { type: "constant", value: 0.8 },
        ],
      },
      keys: [{ at: 0, value: 0 }, { at: 0.5, value: 0.5 }, { at: 1, value: 1 }],
    };
    assert.ok(
      nclose(
        AutoMovieGeometryMaterial.proceduralPattern({ pattern: agg, seed: 1, scale: 1 }, [0, 0, 0]),
        0.6,
        1e-12,
      ),
    );

    // 6. wearWeight skips fractal noise completely outside the wear band or at amount === 0 (no NaN).
    const edgeLayer = {
      at: "convex" as const,
      color: { r: 0.6, g: 0.5, b: 0.4, a: 1, hex: null },
      roughness: 0.8,
      width: 0.05,
      amount: 1,
    };
    const outsideWear = countImul(() =>
      AutoMovieGeometryMaterial.wearWeight(edgeLayer, 0.1, 1, { x: 0.1, y: 0.2, z: 0.3 }),
    );
    assert.equal(outsideWear.value, 0);
    assert.equal(outsideWear.calls, 0);
    const zeroAmountInterior = countImul(() =>
      AutoMovieGeometryMaterial.wearWeight({ ...edgeLayer, amount: 0 }, 0.01, 1, { x: 0.1, y: 0.2, z: 0.3 }),
    );
    assert.equal(zeroAmountInterior.value, 0);
    assert.equal(zeroAmountInterior.calls, 0);
    const zeroAmountAtCrest: number = AutoMovieGeometryMaterial.wearWeight(
      { ...edgeLayer, amount: 0 },
      0,
      1,
      { x: 0.1, y: 0.2, z: 0.3 },
    );
    assert.ok(Number.isFinite(zeroAmountAtCrest) && zeroAmountAtCrest >= 0 && zeroAmountAtCrest <= 1);
    const insideWear = countImul(() =>
      AutoMovieGeometryMaterial.wearWeight(edgeLayer, 0, 1, { x: 0.1, y: 0.2, z: 0.3 }),
    );
    assert.ok(insideWear.calls > 0);

    // 7. pcg3d, proceduralHash, proceduralPieceOffset, and sampleProceduralSurface edit/undo parity.
    assert.deepEqual(AutoMovieGeometryMaterial.pcg3d(1, 2, 3), AutoMovieGeometryMaterial.pcg3d(1, 2, 3));
    assert.deepEqual(AutoMovieGeometryMaterial.proceduralHash(5, 7, 1, 2, 3), AutoMovieGeometryMaterial.proceduralHash(5, 7, 1, 2, 3));
    const off1 = AutoMovieGeometryMaterial.proceduralPieceOffset(5, "tile-1", 0.2);
    const off2 = AutoMovieGeometryMaterial.proceduralPieceOffset(5, "tile-2", 0.2);
    assert.notDeepEqual(off1, off2);
    assert.deepEqual(AutoMovieGeometryMaterial.proceduralPieceOffset(5, "tile-1", 0.2), off1);
  });
});

test("proceduralFrame uses sampling X only below the one microradian cross threshold", () => {
  for (const scale of [0.5, 1, 2])
    for (const x of [1e-9, 0.999e-6, 1.001e-6]) {
      const frame = AutoMovieGeometryMaterial.proceduralFrame({ x: x * scale, y: 0, z: scale });
      assert.equal(frame.across[1], x < 1e-6 ? 1 : -1);
    }
});

test("keyed words and piece displacements agree with integer arithmetic", () => {
  const api = AutoMovieGeometryMaterial;
  const word = (x: bigint) => BigInt.asUintN(32, x);
  function mix(input: bigint[]): bigint[] {
    let state = input.map((x) => word(1664525n * x + 1013904223n));
    for (let round = 0; round < 2; ++round) {
      if (round) state = state.map((x) => x ^ (x >> 16n));
      for (let i = 0; i < 3; ++i)
        state[i] = word(state[i]! + state[(i + 1) % 3]! * state[(i + 2) % 3]!);
    }
    return state;
  }
  for (const seed of [0, 12345, 0xffffffff]) {
    const key = mix([BigInt(seed), 71n, 0x9e3779b9n]);
    const cell = [-17n, 0n, 0xffffffffn];
    const words = mix(cell.map((x, i) => x ^ key[i]!));
    assert.deepEqual(api.proceduralHash(seed, 71, -17, 0, 0xffffffff), words.map(Number));
    for (const id of ["", "oak", "oak-\uD83C\uDF33"]) {
      let hash = 0x811c9dc5n;
      for (let i = 0; i < id.length; ++i)
        hash = word((hash ^ BigInt(id.charCodeAt(i))) * 0x01000193n);
      const offset = mix([BigInt(seed), hash, 48n]);
      for (const scale of [0, 0.125, 4])
        assert.deepEqual(api.proceduralPieceOffset(seed, id, scale),
          offset.map((x) => Number(x) * scale / 2 ** 26));
    }
  }
  const frame = api.proceduralFrame({ x: 1e-6, y: 0, z: 0.9999999999995001 });
  assert.equal(frame.along[0], 1e-6);
  assert.equal(frame.across[1], -1);
});

test("module UV samples agree with a prepared shift after a mirror edit and undo", () => {
  const api = AutoMovieGeometryMaterial;
  const color = { r: 0, g: 0, b: 0, a: 1, hex: null };
  const surface: IAutoMovieSampleProceduralSurface.IPieceSurface = {
    colors: [color, { ...color, r: 1 }], roughness: { atZero: 0, atOne: 1 },
    relief: 0.001, seed: 5, scale: 0.25, pattern: PATTERNS.plaster,
    piece: {
      sheet: "module", tile: { u: 2, v: 3 },
      transform: { id: "wall/0", offset: { x: 0.25, y: -0.125 }, scale: { x: 2, y: 1 }, rotationDeg: 0 },
    },
  };
  const apply = (scale: number) => {
    surface.piece.transform.scale.x = scale;
    const shift = api.proceduralPieceOffset(surface.seed, "wall/0", surface.scale);
    return Array.from({ length: 16 }, (_, i) => {
      const uv = { u: i / 16, v: (16 - i) / 16 };
      const point = {
        x: 2 * (scale * uv.u + 0.25) + shift[0],
        y: 3 * (uv.v - 0.125) + shift[1],
        z: 0.3 + shift[2],
      };
      const sample = api.sampleProceduralSurface({ type: "piece", surface, uv, offset: 0.3 });
      const { piece, ...base } = surface;
      assert.equal(piece.sheet, "module");
      assert.deepEqual(sample, api.sampleProceduralSurface({ type: "object", surface: base, point }));
      return sample.value;
    });
  };
  const original = apply(2);
  assert.notDeepEqual(apply(-2), original);
  assert.deepEqual(apply(2), original);
});

/** Places inside a cube, on a face, on an edge and on a vertex of the lattice, on both sides of zero. */
const LATTICE_PLACES: readonly { readonly at: proceduralOracle.ITriple; readonly corners: number }[] = [
  { at: [1.3, -2.7, 0.4], corners: 8 },
  { at: [-0.25, -3.875, -7.5], corners: 8 },
  { at: [-3, 0.375, -1.625], corners: 4 },
  { at: [2.125, -4, 5.75], corners: 4 },
  { at: [-1.5, 0.625, 6], corners: 4 },
  { at: [0, 0, -0.875], corners: 2 },
  { at: [-5.25, 3, -2], corners: 2 },
  { at: [-1, 4, 0], corners: 0 },
];

test("noise is the faded sum of eight corners and asks only for the corners that weigh anything", (): void => {
  for (const { at, corners } of LATTICE_PLACES)
    for (const [seed, layer] of [[4, 1], [0xffffffff, 0], [0, 0xffffffff]] as const) {
      const run = countMath("imul", (): number => AutoMovieGeometryMaterial.proceduralNoise(seed, layer, ...at));
      // A few hundred roundings of terms below four stay under this.
      const expected: number = proceduralOracle.noise(seed, layer, at);
      assert.ok(nclose(run.value, expected, 1e-12), `${run.value} for ${expected} at ${at}`);
      // Nine products make the key and seven the first word of a corner.
      const bound: number = corners === 0 ? 0 : 9 + 7 * corners;
      assert.ok(run.calls <= bound, `${run.calls} products at ${at}`);
      const eager = countMath("imul", (): void => {
        for (let corner: number = 0; corner < 8; ++corner)
          AutoMovieGeometryMaterial.proceduralHash(seed, layer, corner & 1, (corner >> 1) & 1, corner >> 2);
      });
      assert.ok(eager.calls > bound);
    }
});

test("octaves add up to their weighted mean where weights, frequencies and layers leave their range", (): void => {
  const at: proceduralOracle.ITriple = [0.3, -0.7, 0.45];
  const cases: readonly { settings: IAutoMovieProceduralPattern.IFractal; at: proceduralOracle.ITriple }[] = [
    { settings: { layer: 7, octaves: 5, lacunarity: 2, gain: 0.5 }, at },
    { settings: { layer: 7, octaves: 4, lacunarity: 1.75, gain: 1 }, at },
    // The weights of 600 octaves reach 2^1198. One frequency keeps every octave off the lattice.
    { settings: { layer: 7, octaves: 600, lacunarity: 1, gain: 4 }, at },
    // The frequency passes 2^1023, and only then does the place leave the origin, up to (1.5, 2.5, 3.5).
    {
      settings: { layer: 7, octaves: 1075, lacunarity: 2, gain: 1 },
      at: [3 * Number.MIN_VALUE, 5 * Number.MIN_VALUE, 7 * Number.MIN_VALUE],
    },
    // The frequency falls to 2^-1200 behind a second octave at (1.25, -0.625, 2.375).
    {
      settings: { layer: 7, octaves: 3, lacunarity: 2 ** -600, gain: 1 },
      at: [1.25 * 2 ** 600, -0.625 * 2 ** 600, 2.375 * 2 ** 600],
    },
    // The second octave belongs to stream zero.
    { settings: { layer: 0xffffffff, octaves: 2, lacunarity: 2, gain: 1 }, at },
  ];
  for (const { settings, at: place } of cases) {
    const value: number = AutoMovieGeometryMaterial.proceduralFractal(11, settings, ...place);
    const expected: number = proceduralOracle.fractal(11, settings, place);
    assert.notEqual(expected, 0);
    assert.ok(nclose(value, expected, 1e-12), `${value} for ${expected} with ${JSON.stringify(settings)}`);
  }
  // 1.5 * 2^1023 is a multiple of 2^32, before and after it doubles past the range.
  const wide: IAutoMovieProceduralPattern.IFractal = { layer: 3, octaves: 2, lacunarity: 2, gain: 1 };
  assert.ok(
    nclose(
      AutoMovieGeometryMaterial.proceduralFractal(11, wide, 1.5 * 2 ** 1023, 0.3, 0.45),
      proceduralOracle.fractal(11, wide, [0, 0.3, 0.45]),
      1e-12,
    ),
  );
});

test("octaves without weight and places on the lattice read no noise", (): void => {
  const at: proceduralOracle.ITriple = [0.3, -0.7, 0.45];
  const products = (settings: Partial<IAutoMovieProceduralPattern.IFractal>, place: proceduralOracle.ITriple): number =>
    countMath("imul", (): number =>
      AutoMovieGeometryMaterial.proceduralFractal(11, { ...FRACTAL, ...settings }, ...place),
    ).calls;
  for (const octaves of [8, 16]) {
    assert.ok(products({ octaves }, at) <= 65 * octaves);
    assert.ok(products({ octaves, gain: 0 }, at) <= 65);
    assert.equal(products({ octaves }, [-3, 0, 12]), 0);
    // The eager reader takes every corner of every octave.
    const eager = countMath("imul", (): void => {
      for (let corner: number = 0; corner < 8 * octaves; ++corner)
        AutoMovieGeometryMaterial.proceduralHash(11, corner >> 3, corner & 1, (corner >> 1) & 1, (corner >> 2) & 1);
    });
    assert.ok(eager.calls > 65 * octaves);
  }
});

test("cells give the two nearest of 27 features, equal where cubes share one rounded origin", (): void => {
  for (let s: number = 0; s < 32; ++s) {
    const at: proceduralOracle.ITriple = [
      ((s * 0.6180339887) % 1) * 6 - 3,
      ((s * 0.7548776662) % 1) * 6 - 3,
      ((s * 0.569840291) % 1) * 6 - 3,
    ];
    const [f1, f2]: readonly number[] = proceduralOracle.distances(7, 0xffffffff, at);
    const pair: readonly number[] = AutoMovieGeometryMaterial.proceduralCells(7, 0xffffffff, ...at);
    assert.ok(nclose(pair[0]!, f1!, 1e-14) && nclose(pair[1]!, f2!, 1e-14), `${pair} for ${f1}, ${f2}`);
  }
  // 2^54 - 1 and 2^54 + 1 both round to 2^54, so three cubes hold each feature at one distance.
  const tied: readonly number[] = AutoMovieGeometryMaterial.proceduralCells(7, 16, 2 ** 54, 0.375, -1.25);
  assert.ok(Object.is(tied[0], tied[1]) && tied[0]! > 0);
});

test("a first rank at a feature tests one cube and a pair fewer than all", (): void => {
  const at: IAutoMovieProceduralPattern.IPlace = {
    x: { type: "coordinate", direction: { x: 1, y: 0, z: 0 } },
    y: { type: "coordinate", direction: { x: 0, y: 1, z: 0 } },
    z: { type: "coordinate", direction: { x: 0, y: 0, z: 1 } },
  };
  for (const count of [8, 16]) {
    let first: number = 0;
    let pair: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const own: proceduralOracle.ITriple = [i - 4, 3 - i, 2 * i];
      const feature = proceduralOracle
        .cube(5, 9, own)
        .map((share: bigint, axis: number): number => own[axis]! + Number(share) / 2 ** 32) as [number, number, number];
      const nearest = countMath("imul", (): number =>
        AutoMovieGeometryMaterial.proceduralPattern(
          { pattern: { type: "cells", at, layer: 9, nearest: 1 }, seed: 5, scale: 1 },
          feature,
        ),
      );
      assert.equal(nearest.value, 0);
      first += nearest.calls;
      pair += countMath("imul", () => AutoMovieGeometryMaterial.proceduralCells(5, 9, ...feature)).calls;
    }
    // Nine products make the key and nine each feature. A full scan tests 27.
    assert.ok(first <= 18 * count, `${first} products for ${count} first ranks`);
    assert.ok(pair > 18 * count && pair < 252 * count, `${pair} products for ${count} pairs`);
  }
});

test("a frame is the basis of its axis on both references, from no more roots than it has lengths", (): void => {
  const cases: readonly {
    axis: IAutoMovieVector3;
    along: proceduralOracle.ITriple;
    across: proceduralOracle.ITriple;
    normal: proceduralOracle.ITriple;
    roots: number;
  }[] = [
    // By hand: across is along x Z over its length, and normal is along x across.
    { axis: { x: 0, y: 2, z: 0 }, along: [0, 1, 0], across: [1, 0, 0], normal: [0, 0, -1], roots: 2 },
    {
      axis: { x: 3, y: -4, z: 12 },
      along: [3 / 13, -4 / 13, 12 / 13],
      across: [-4 / 5, -3 / 5, 0],
      normal: [36 / 65, -48 / 65, -25 / 65],
      roots: 2,
    },
    // Along Z the reference is X.
    { axis: { x: 0, y: 0, z: 7 }, along: [0, 0, 1], across: [0, 1, 0], normal: [-1, 0, 0], roots: 3 },
    { axis: { x: 0, y: 0, z: -5 }, along: [0, 0, -1], across: [0, -1, 0], normal: [-1, 0, 0], roots: 3 },
  ];
  for (const { axis, roots, ...expected } of cases) {
    const run = countMath("sqrt", () => AutoMovieGeometryMaterial.proceduralFrame(axis));
    for (const name of ["along", "across", "normal"] as const)
      for (const k of [0, 1, 2] as const)
        assert.ok(nclose(run.value[name][k], expected[name][k], ulps(1, 8)), `${name}[${k}] of ${JSON.stringify(axis)}`);
    assert.ok(run.calls <= roots, `${run.calls} roots`);
    // Taking the lengths of the axis, of its cross with Z and of each transverse vector afresh.
    const length = (v: proceduralOracle.ITriple): number => Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    const afresh = countMath("sqrt", (): number =>
      length([axis.x, axis.y, axis.z]) + length([axis.y, -axis.x, 0]) + length(expected.across) + length(expected.normal),
    );
    assert.ok(afresh.calls > roots);
  }
});

test("wear follows the cubic of its distance, facing or noise down to coverages that vanish beside one", (): void => {
  const layer = (
    at: IAutoMovieMaterialWear.ILayer["at"],
    amount: number,
    width: number = 1,
  ): IAutoMovieMaterialWear.ILayer => ({
    at, amount, width, color: { r: 1, g: 1, b: 1, a: 1, hex: null }, roughness: 1,
  });
  // On the lattice the centred noise is one half, so each value follows by hand from 3s² - 2s³.
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const [own, measure, expected] of [
    [layer("convex", 1e-20), 1e-18, 0],
    [layer("convex", 1e-20), 5e-21, 0.25],
    [layer("concave", 0.5, 0.1), 0.0125, 0.421875],
    [layer("concave", 0.5, 0.1), -3, 0.5],
    [layer("facing", 0.5), 0.75, 0.25],
    [layer("facing", 0.5), 0.5, 0],
    [layer("facing", 1), -0.25, 0],
    // A layer everywhere reads no measure.
    [layer("everywhere", 1), -9, 0.5],
    [layer("everywhere", 0.75), 9, 7 / 27],
    [layer("everywhere", 0.5), 9, 0],
  ] as const) {
    const weight: number = AutoMovieGeometryMaterial.wearWeight(own, measure, 3, origin);
    assert.ok(nclose(weight, expected, ulps(1, 8)), `${own.at} ${own.amount} at ${measure}: ${weight}`);
  }
  // Off the lattice the same envelopes carry the noise of four octaves of stream one.
  const point: IAutoMovieVector3 = { x: 0.13, y: -0.21, z: 0.34 };
  const width: number = 0.2;
  const noise: number =
    0.5 + 0.5 * proceduralOracle.fractal(3, FRACTAL, [point.x / width, point.y / width, point.z / width]);
  const cubic = (s: number): number => (s <= 0 ? 0 : s >= 1 ? 1 : 3 * s ** 2 - 2 * s ** 3);
  for (const amount of [0.6, 0.9, 1]) {
    for (const [at, measure, expected] of [
      ["convex", 0.05, cubic(1 - 0.05 / (amount * width)) * noise],
      ["facing", 0.8, cubic(1 - 0.2 / amount) * noise],
      ["everywhere", 0, cubic(1 - (1 - noise) / amount)],
    ] as const)
      assert.ok(nclose(AutoMovieGeometryMaterial.wearWeight(layer(at, amount, width), measure, 3, point), expected, 1e-12));
  }
  // Half of the probes lie past the reach of the layer. They read none of its 65 products an octave.
  for (const count of [8, 16]) {
    const probe = (measure: number): number =>
      AutoMovieGeometryMaterial.wearWeight(layer("convex", 0.5, width), measure, 3, point);
    const run = countMath("imul", (): void => {
      for (let i: number = 0; i < count; ++i) probe(i % 2 === 0 ? 0 : width);
    });
    const eager = countMath("imul", (): void => {
      for (let i: number = 0; i < count; ++i) probe(0);
    });
    assert.ok(run.calls <= (count / 2) * 65 * FRACTAL.octaves && eager.calls > (count / 2) * 65 * FRACTAL.octaves);
  }
});

describe("AutoMovieGeometryMaterial pieces", (): void => {
  const LOW: IAutoMovieColor = { r: 0.1, g: 0.2, b: 0.9, a: 1, hex: null };
  const HIGH: IAutoMovieColor = { r: 0.6, g: 0.05, b: 0.3, a: 1, hex: null };
  const TURN: number = 30;

  /** A piece turned by 30 degrees and mirrored in U. */
  function piece(
    sheet: "module" | "face",
    pattern: IAutoMovieProceduralPattern = PATTERNS.plaster,
  ): IAutoMovieSampleProceduralSurface.IPieceSurface {
    return {
      pattern, seed: 5, scale: 0.25, colors: [LOW, HIGH], roughness: { atZero: 0.9, atOne: 0.2 }, relief: 0.004,
      piece: {
        sheet, tile: { u: 0.6, v: 1.1 },
        transform: { id: "wall/7", offset: { x: 0.25, y: -0.125 }, scale: { x: -2, y: 1.5 }, rotationDeg: TURN },
      },
    };
  }

  /** The place of a UV in features, from the matrix of the turn, the mirror, the shift and the tile. */
  function place(
    surface: IAutoMovieSampleProceduralSurface.IPieceSurface,
    { uv, offset }: AutoMovieGeometryMaterial.IPiecePoint,
  ): proceduralOracle.ITriple {
    // Turning by minus 30 degrees takes (1, 0) to (√3/2, -1/2).
    const cosine: number = Math.sqrt(3) / 2;
    const x: number = 0.6 * (-2 * (cosine * uv.u + uv.v / 2) + 0.25);
    const y: number = 1.1 * (1.5 * (cosine * uv.v - uv.u / 2) - 0.125);
    let word: bigint = 0x811c9dc5n;
    for (const letter of "wall/7") word = BigInt.asUintN(32, (word ^ BigInt(letter.charCodeAt(0))) * 0x01000193n);
    const shift: readonly number[] =
      surface.piece.sheet === "face"
        ? [0, 0, 0]
        : proceduralOracle.words([5n, word, 48n]).map((own: bigint): number => Number(own) / 2 ** 26);
    return [x / 0.25 + shift[0]!, y / 0.25 + shift[1]!, offset / 0.25 + shift[2]!];
  }

  const PROBES: readonly AutoMovieGeometryMaterial.IPiecePoint[] = Array.from(
    { length: 16 },
    (_: unknown, i: number): AutoMovieGeometryMaterial.IPiecePoint => ({
      uv: { u: ((i * 0.6180339887) % 1) * 3 - 1, v: ((i * 0.7548776662) % 1) * 2 - 1 },
      offset: 0.02 * (i % 3) - 0.01,
    }),
  );

  test("a sample of a turned, mirrored piece is the field at the place of its UV in every channel", (): void => {
    for (const sheet of ["module", "face"] as const)
      for (const pattern of [PATTERNS.plaster, PATTERNS.stone]) {
        const surface = piece(sheet, pattern);
        for (const probe of PROBES) {
          const value: number = Math.min(
            1,
            Math.max(0, proceduralOracle.value(pattern, 5, place(surface, probe))),
          );
          const sample = AutoMovieGeometryMaterial.sampleProceduralSurface({ type: "piece", surface, ...probe });
          // 64 features of shift leave a place to 1e-13, on slopes below a hundred.
          assert.ok(nclose(sample.value, value, 1e-11), `${sheet}: ${sample.value} for ${value}`);
          for (const [actual, zero, one] of [
            [sample.color.r, 0.1, 0.6],
            [sample.color.g, 0.2, 0.05],
            [sample.color.b, 0.9, 0.3],
            [sample.roughness, 0.9, 0.2],
            [sample.height, 0, 0.004],
          ] as const)
            assert.ok(nclose(actual, zero * (1 - value) + one * value, 1e-11));
          assert.equal(sample.color.a, null);
          assert.equal(sample.color.hex, null);
        }
      }
  });

  test("a place whose metres leave the range keeps its features", (): void => {
    const surface: IAutoMovieSampleProceduralSurface.IPieceSurface = {
      ...piece("face", { type: "coordinate", direction: { x: 2 ** -600, y: 0, z: 0 } }),
      scale: 2 ** 600,
      piece: {
        sheet: "face", tile: { u: 2 ** 600, v: 1 },
        transform: { id: "far", offset: { x: 0, y: 0 }, scale: { x: 2 ** 600, y: 1 }, rotationDeg: 0 },
      },
    };
    // 0.625 * 2^1200 metres are 0.625 * 2^600 features, of which the field reads 2^-600.
    const sample = AutoMovieGeometryMaterial.sampleProceduralSurface({
      type: "piece", surface, uv: { u: 0.625, v: 0 }, offset: 0,
    });
    assert.equal(sample.value, 0.625);
  });

  test("a batch gives each probe its own record in order, also for equal probes and an unread place", (): void => {
    const constant: IAutoMovieProceduralPattern = { type: "constant", value: 0.375 };
    const probes: readonly AutoMovieGeometryMaterial.IPiecePoint[] = [
      PROBES[2]!, PROBES[5]!, { uv: { ...PROBES[2]!.uv }, offset: PROBES[2]!.offset }, PROBES[1]!,
    ];
    for (const surface of [piece("module"), piece("face", PATTERNS.stone), piece("module", PATTERNS.fabric), piece("module", constant)])
      for (const own of [probes, probes.slice(0, 1)]) {
        const expected = own.map((probe) =>
          AutoMovieGeometryMaterial.sampleProceduralSurface({ type: "piece", surface, ...probe }),
        );
        const batch = AutoMovieGeometryMaterial.sampleProceduralPiece(surface, own);
        assert.deepEqual(batch, expected);
        batch[0]!.color.r = -1;
        batch[0]!.value = -1;
        assert.deepEqual(batch.slice(1), expected.slice(1));
        assert.deepEqual(AutoMovieGeometryMaterial.sampleProceduralPiece(surface, own), expected);
      }
    assert.equal(AutoMovieGeometryMaterial.sampleProceduralPiece(piece("module", constant), probes)[3]!.value, 0.375);
  });

  test("a batch turns its sheet, folds its name and makes each stream once, and none that no probe reads", (): void => {
    /** The surface with a count of the reads of its turn, which each preparation of a sheet makes once. */
    function watch(own: IAutoMovieSampleProceduralSurface.IPieceSurface): { surface: typeof own; turns: () => number } {
      let turns: number = 0;
      Object.defineProperty(own.piece.transform, "rotationDeg", {
        enumerable: true,
        get: (): number => {
          ++turns;
          return TURN;
        },
      });
      return { surface: own, turns: (): number => turns };
    }
    const letters: number = "wall/7".length;
    for (const count of [8, 16]) {
      const probes = PROBES.slice(0, count);
      const batch = watch(piece("module"));
      const together = countMath("imul", () => AutoMovieGeometryMaterial.sampleProceduralPiece(batch.surface, probes));
      // One fold and shift, one key for each of four octaves, and 56 products for each octave of a probe.
      const bound: number = letters + 9 + FRACTAL.octaves * (9 + 56 * count);
      assert.ok(together.calls <= bound, `${together.calls} products for ${count} probes`);
      assert.ok(batch.turns() <= 1);
      const single = watch(piece("module"));
      const apart = countMath("imul", (): void => {
        for (const probe of probes)
          AutoMovieGeometryMaterial.sampleProceduralSurface({ type: "piece", surface: single.surface, ...probe });
      });
      assert.ok(apart.calls > bound && single.turns() > 1);
      const still = watch(piece("module", { type: "constant", value: 0.5 }));
      const unread = countMath("imul", (): void => {
        AutoMovieGeometryMaterial.sampleProceduralPiece(still.surface, probes);
        AutoMovieGeometryMaterial.sampleProceduralPiece(batch.surface, []);
      });
      assert.equal(unread.calls, 0);
      assert.equal(still.turns(), 0);
      assert.ok(batch.turns() <= 1);
    }
  });
});
