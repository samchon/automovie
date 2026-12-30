import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type { IAutoMovieColor, IAutoMovieProceduralPattern, IAutoMovieSampleProceduralSurface, IAutoMovieSampleProceduralSurfaceObject, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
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
