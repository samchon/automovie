import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { buildTestSeamStrip } from "../test/implicit-surface/buildTestSeamStrip";
import { bakeImplicitInBetweens } from "./bakeImplicitInBetweens";
import { bakeImplicitInBetweensBatch } from "./bakeImplicitInBetweensBatch";
import { fitImplicitRegion } from "./fitImplicitRegion";
import { partitionImplicitRange } from "./partitionImplicitRange";
import { prepareImplicitRegionIndex } from "./prepareImplicitRegionIndex";
import { prepareImplicitRegions } from "./prepareImplicitRegions";

const RADIUS: number = 0.03;
const HALF: number = 0.1;
const RINGS: number = 41;
const AROUND: number = 32;
const CLEARANCE: number = 2.5e-4;

interface ISample {
  angle: number;
  vertices: Int32Array;
  shifts: Float64Array;
}

/** A capped tube along x through the origin: rings, then the two cap centres. */
function capsule(): {
  positions: number[];
  normals: number[];
  indices: number[];
} {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i < RINGS; ++i)
    for (let j: number = 0; j < AROUND; ++j) {
      const angle: number = (2 * Math.PI * j) / AROUND;
      positions.push(
        -HALF + (2 * HALF * i) / (RINGS - 1),
        RADIUS * Math.cos(angle),
        RADIUS * Math.sin(angle),
      );
      normals.push(0, Math.cos(angle), Math.sin(angle));
    }
  const low: number = RINGS * AROUND;
  positions.push(-HALF, 0, 0, HALF, 0, 0);
  normals.push(-1, 0, 0, 1, 0, 0);
  for (let i: number = 0; i + 1 < RINGS; ++i)
    for (let j: number = 0; j < AROUND; ++j) {
      const a: number = i * AROUND + j;
      const b: number = i * AROUND + ((j + 1) % AROUND);
      indices.push(a, a + AROUND, b, b, a + AROUND, b + AROUND);
    }
  for (let j: number = 0; j < AROUND; ++j) {
    const next: number = (j + 1) % AROUND;
    indices.push(low, j, next);
    indices.push(
      low + 1,
      (RINGS - 1) * AROUND + next,
      (RINGS - 1) * AROUND + j,
    );
  }
  return { positions, normals, indices };
}

function turn(
  axis: readonly [number, number, number],
  angle: number,
): IAutoMovieQuaternion {
  const s: number = Math.sin(angle / 2);
  return {
    x: axis[0] * s,
    y: axis[1] * s,
    z: axis[2] * s,
    w: Math.cos(angle / 2),
  };
}

function bone(
  position: readonly [number, number, number],
  rotation: IAutoMovieQuaternion,
): IAutoMovieResolvedBone {
  return {
    bone: "chassis",
    localRotation: rotation,
    worldPosition: { x: position[0], y: position[1], z: position[2] },
    worldRotation: rotation,
  };
}

function rotate(
  q: IAutoMovieQuaternion,
  px: number,
  py: number,
  pz: number,
): [number, number, number] {
  const tx: number = 2 * (q.y * pz - q.z * py);
  const ty: number = 2 * (q.z * px - q.x * pz);
  const tz: number = 2 * (q.x * py - q.y * px);
  return [
    px + q.w * tx + (q.y * tz - q.z * ty),
    py + q.w * ty + (q.z * tx - q.x * tz),
    pz + q.w * tz + (q.x * ty - q.y * tx),
  ];
}

/**
 * Two capsules along x, each carried rigidly by a bone at its centre: A at
 * the origin and B resting `lift` above it.
 */
function fixture(lift: number): {
  input: Parameters<typeof prepareImplicitRegions>[0];
  restBones: IAutoMovieResolvedBone[];
  pose(gap: number, angle: number): IAutoMovieResolvedBone[];
  skin(posed: readonly IAutoMovieResolvedBone[]): Float64Array;
} {
  const shape = capsule();
  const count: number = shape.positions.length / 3;
  const restBones: IAutoMovieResolvedBone[] = [
    bone([0, 0, 0], turn([1, 0, 0], 0)),
    bone([0, 0, lift], turn([1, 0, 0], 0)),
  ];
  const restPositions: number[] = [];
  const restNormals: number[] = [];
  for (const carrier of restBones)
    for (let v: number = 0; v < count; ++v) {
      restPositions.push(
        shape.positions[3 * v]! + carrier.worldPosition.x,
        shape.positions[3 * v + 1]! + carrier.worldPosition.y,
        shape.positions[3 * v + 2]! + carrier.worldPosition.z,
      );
      restNormals.push(
        shape.normals[3 * v]!,
        shape.normals[3 * v + 1]!,
        shape.normals[3 * v + 2]!,
      );
    }
  const vertexRegions: Int32Array = new Int32Array(2 * count).fill(1, count);
  const regions: IAutoMovieImplicitRegion[] = [0, 1].map(
    (r: number): IAutoMovieImplicitRegion => {
      const centre = restBones[r]!.worldPosition;
      const field: IAutoMovieImplicitRegion | null = fitImplicitRegion(
        restPositions,
        restNormals,
        Array.from(
          { length: count },
          (_: unknown, v: number): number => r * count + v,
        ),
        [centre.x - HALF, centre.y, centre.z, centre.x + HALF, centre.y, centre.z],
        [false, false],
        50,
      );
      assert.ok(field !== null);
      return field;
    },
  );
  const indices: number[] = [
    ...shape.indices,
    ...shape.indices.map((i: number): number => i + count),
  ];
  return {
    input: {
      regions,
      carriers: [0, 1],
      restBones,
      restPositions,
      vertexRegions,
      pairs: [[0, 1]],
      clearance: CLEARANCE,
      indices,
      restNormals,
    },
    restBones,
    pose(gap: number, angle: number): IAutoMovieResolvedBone[] {
      return [
        restBones[0]!,
        bone([0, 0, 2 * RADIUS + gap], turn([0, 0, 1], angle)),
      ];
    },
    skin(posed: readonly IAutoMovieResolvedBone[]): Float64Array {
      const out: Float64Array = new Float64Array(restPositions.length);
      for (let v: number = 0; v < 2 * count; ++v) {
        const r: number = vertexRegions[v]!;
        const rest: IAutoMovieResolvedBone = restBones[r]!;
        const moved: IAutoMovieResolvedBone = posed[r]!;
        const turned: [number, number, number] = rotate(
          moved.worldRotation,
          restPositions[3 * v]! - rest.worldPosition.x,
          restPositions[3 * v + 1]! - rest.worldPosition.y,
          restPositions[3 * v + 2]! - rest.worldPosition.z,
        );
        out[3 * v] = turned[0]! + moved.worldPosition.x;
        out[3 * v + 1] = turned[1]! + moved.worldPosition.y;
        out[3 * v + 2] = turned[2]! + moved.worldPosition.z;
      }
      return out;
    },
  };
}

/** The fields of the two regions of a strip, which reach a tenth of a metre and as far as stated. */
function stripFields(radius: number): IAutoMovieImplicitRegion[] {
  return [0.1, radius].map((own) => ({
    centres: [], alphas: [], betas: [], radius: own, bounds: [0, 0, 0, 1, 1, 1],
  }));
}

/** Bitwise equality of one projection pair. */
function assertSameProjection(
  expected: { vertices: Int32Array; shifts: Float64Array },
  actual: { vertices: Int32Array; shifts: Float64Array },
): void {
  assert.equal(actual.vertices.length, expected.vertices.length);
  for (let i: number = 0; i < expected.vertices.length; ++i)
    assert.equal(actual.vertices[i], expected.vertices[i]);
  assert.equal(actual.shifts.length, expected.shifts.length);
  for (let i: number = 0; i < expected.shifts.length; ++i)
    assert.equal(actual.shifts[i], expected.shifts[i]);
}

describe("prepareImplicitRegionIndex", (): void => {
  test("sparse fields clear no rectangle of partner and cluster flags on a new pose", () => {
    const rest = bone([0, 0, 0], turn([1, 0, 0], 0));
    const cleared = [4, 8].map((n) => {
      const size = n * 32;
      const positions = new Float64Array(3 * size);
      for (let v = 0; v < size; ++v) positions[3 * v] = v;
      const field: IAutoMovieImplicitRegion = {
        alphas: [], betas: [], centres: [], radius: 1, bounds: [-1, -1, -1, size, 1, 1],
      };
      const projector = prepareImplicitRegions({
        regions: [field, ...Array.from({ length: n }, (_, i) => ({
          ...field, bounds: [32 * i, -1, -1, 32 * i + 31, 1, 1],
        }))],
        carriers: new Int32Array(n + 1),
        pairs: Array.from({ length: n }, (_, i) => [0, i + 1] as const),
        restBones: [rest], restPositions: positions, vertexRegions: new Int32Array(size), clearance: 0,
      }, {
        gridOf: () => () => 0,
        geodesicToPartner: () => null, regionTrisOf: () => null,
        surfaceFactoryOf: () => null, restSurfaceOf: () => null,
      }).instantiate();
      assert.ok(projector.place([rest]));
      let bytes = 0;
      const fill = Uint8Array.prototype.fill;
      try {
        Uint8Array.prototype.fill = function (value, start, end) {
          if (value === 0) bytes += this.length;
          fill.call(this, value, start, end);
          return this;
        };
        projector.forEachShift(positions, () => assert.fail("a zero field cannot move a vertex"));
      } finally {
        Uint8Array.prototype.fill = fill;
      }
      return bytes;
    });
    assert.deepEqual(cleared, [0, 0]);
  });

  test("field-only contacts survive 256 and 512 simultaneous partners in one or more leaves", () => {
    const rotation = turn([1, 0, 0], 0);
    const fixed = bone([0, 0, 0], rotation);
    const field: IAutoMovieImplicitRegion = {
      alphas: [], betas: [], centres: [], radius: 1, bounds: [-1, -1, -1, 1, 1, 1],
    };
    for (const size of [1, 64]) {
      const positions = new Float64Array(3 * size);
      for (let v = 0; v < size; ++v) positions[3 * v + 1] = v / size;
      const counts = [1, 255, 256, 257, 512].map((n) => {
        const projector = prepareImplicitRegions({
          regions: Array.from({ length: n + 1 }, () => field),
          carriers: Array.from({ length: n + 1 }, (_, i) => i === 1 ? 1 : 0),
          pairs: Array.from({ length: n }, (_, i) => [0, i + 1] as const),
          restBones: [fixed, fixed], restPositions: positions,
          vertexRegions: new Int32Array(size), clearance: 0,
        }, {
          gridOf: (r) => (x, _y, _z, gradient) => {
            if (gradient) gradient.set([r === 1 ? 1 : 0, 0, 0]);
            return r === 1 ? 0.5 + x : r === 0 ? 0.5 : 0;
          },
          geodesicToPartner: () => null, regionTrisOf: () => null,
          surfaceFactoryOf: () => null, restSurfaceOf: () => null,
        }).instantiate();
        let count = 0;
        for (const offset of [1 / 16, 0, 1 / 32]) {
          assert.ok(projector.place([fixed, bone([-offset, 0, 0], rotation)]));
          projector.forEachShift(positions, (v, dx, dy, dz) => {
            assert.equal(v, count % size);
            assert.deepEqual([dx, dy, dz], [-offset, 0, 0]);
            ++count;
          });
        }
        return count;
      });
      assert.deepEqual(counts, Array(5).fill(2 * size));
    }
  });

  test("sharing the mesh index across preparations is bit-identical", (): void => {
    const world = fixture(0.07);
    const independentA = prepareImplicitRegions(world.input).instantiate();
    const independentB = prepareImplicitRegions(world.input).instantiate();
    const shared = prepareImplicitRegionIndex({
      regions: world.input.regions,
      restPositions: world.input.restPositions,
      vertexRegions: world.input.vertexRegions,
      indices: world.input.indices,
      restNormals: world.input.restNormals,
    });
    const sharedA = prepareImplicitRegions(world.input, shared).instantiate();
    const sharedB = prepareImplicitRegions(world.input, shared).instantiate();
    // A sweep pressing through clearance with twist, so both the surface and
    // the geodesic/seam paths activate and the rest cache refills per vertex.
    for (let step: number = 0; step <= 8; ++step) {
      const gap: number = 0.012 - step * 0.002;
      const angle: number = (step * Math.PI) / 16;
      const posed: IAutoMovieResolvedBone[] = world.pose(gap, angle);
      for (const [independent, sharedProjector] of [
        [independentA, sharedA],
        [independentB, sharedB],
      ] as const) {
        assert.equal(sharedProjector.place(posed), independent.place(posed));
        const positions: Float64Array = world.skin(posed);
        assertSameProjection(
          independent.project(positions.slice()),
          sharedProjector.project(positions.slice()),
        );
      }
    }
  });

  test("the zero-allocation merge reproduces the map oracle bitwise", (): void => {
    // Per-vertex onset at a spread of angles, growth bending twice, so both
    // deviation checks and the onset-kink estimate drive splitting.
    const count: number = 37;
    const onsets: Float64Array = new Float64Array(count);
    for (let v: number = 0; v < count; ++v)
      onsets[v] = 0.15 + (0.7 * v) / (count - 1);
    const sampler = (
      angle: number,
    ): { vertices: Int32Array; shifts: Float64Array } => {
      const vertices: number[] = [];
      const shifts: number[] = [];
      for (let v: number = 0; v < count; ++v) {
        const onset: number = onsets[v]!;
        if (!(angle > onset)) continue;
        const grew: number = angle - onset;
        const magnitude: number =
          grew * grew * (1 + 0.3 * Math.sin(2 * Math.PI * angle));
        vertices.push(v);
        shifts.push(
          magnitude * Math.cos(v),
          magnitude * Math.sin(v),
          magnitude * Math.sin(2 * v),
        );
      }
      return {
        vertices: Int32Array.from(vertices),
        shifts: Float64Array.from(shifts),
      };
    };
    const input = { from: 0, to: 1, tolerance: 1e-4, limit: 24, sample: sampler };
    const actual: ISample[] = bakeImplicitInBetweens(input);
    const expected: ISample[] = bakeReference(input);
    assert.equal(actual.length, expected.length);
    for (let k: number = 0; k < expected.length; ++k) {
      assert.equal(actual[k]!.angle, expected[k]!.angle);
      assertSameProjection(actual[k]!, expected[k]!);
    }
    assert.ok(actual.length > 2);
  });

  test("out-of-order batch execution reduces identically", (): void => {
    const count: number = 11;
    const sampler = (
      angle: number,
    ): { vertices: Int32Array; shifts: Float64Array } => {
      const vertices: number[] = [];
      const shifts: number[] = [];
      for (let v: number = 0; v < count; ++v) {
        const onset: number = 0.2 + (0.5 * v) / (count - 1);
        if (!(angle > onset)) continue;
        const magnitude: number = (angle - onset) * (angle - onset);
        vertices.push(v);
        shifts.push(magnitude, magnitude * 0.5, magnitude * 0.25);
      }
      return {
        vertices: Int32Array.from(vertices),
        shifts: Float64Array.from(shifts),
      };
    };
    const input = { from: 0, to: 1, tolerance: 1e-4, limit: 24, sample: sampler };
    const expected: ISample[] = bakeImplicitInBetweens(input);
    let executions: number = 0;
    const reversing = <T, U>(
      items: readonly T[],
      run: (item: T, index: number) => U,
    ): U[] => {
      const out: (U | undefined)[] = new Array<U | undefined>(
        items.length,
      ).fill(undefined);
      for (let i: number = items.length - 1; i >= 0; --i) {
        out[i] = run(items[i]!, i);
        executions += 1;
      }
      return out as U[];
    };
    const actual: ISample[] = bakeImplicitInBetweens({
      ...input,
      batchMap: reversing,
    });
    assert.ok(executions > 0);
    assert.equal(actual.length, expected.length);
    for (let k: number = 0; k < expected.length; ++k) {
      assert.equal(actual[k]!.angle, expected[k]!.angle);
      assertSameProjection(actual[k]!, expected[k]!);
    }
  });

  test("partitionImplicitRange covers [0, count) disjointly and respects minGrain", (): void => {
    assert.deepEqual(partitionImplicitRange(0, 4), []);
    assert.deepEqual(partitionImplicitRange(10, 1), [{ start: 0, end: 10 }]);
    assert.deepEqual(partitionImplicitRange(3, 8), [
      { start: 0, end: 1 },
      { start: 1, end: 2 },
      { start: 2, end: 3 },
    ]);
    assert.deepEqual(partitionImplicitRange(10, 4), [
      { start: 0, end: 3 },
      { start: 3, end: 6 },
      { start: 6, end: 8 },
      { start: 8, end: 10 },
    ]);
    assert.deepEqual(partitionImplicitRange(10, 8, 4), [
      { start: 0, end: 5 },
      { start: 5, end: 10 },
    ]);
    assert.deepEqual(partitionImplicitRange(3, 4, 4), [{ start: 0, end: 3 }]);
  });

  test("lockstep wave baking matches independent per-spec bakes bitwise across chunk orders", (): void => {
    const specs = [
      { from: 0, to: 1, tolerance: 1e-4, limit: 2 },
      { from: 0, to: 1.5, tolerance: 1e-4, limit: 3 },
      { from: 0, to: 2, tolerance: 1e-4, limit: 24 },
    ] as const;
    const sampleOf = (
      specIndex: number,
      angle: number,
    ): { vertices: Int32Array; shifts: Float64Array } => {
      const vertices: number[] = [];
      const shifts: number[] = [];
      const count: number = 13 + specIndex * 4;
      for (let v: number = 0; v < count; ++v) {
        const onset: number = 0.15 + (0.65 * v) / (count - 1);
        if (!(angle > onset)) continue;
        // Exercise powBinary64 inside wave samples to verify deterministic
        // non-square exponentiation across any execution order.
        const grew: number = angle - onset;
        const mag: number = AutoMovieGeometryMath.pow(grew, 1.5) * (specIndex + 1);
        vertices.push(v);
        shifts.push(mag, mag * 0.5, -mag * 0.25);
      }
      return {
        vertices: Int32Array.from(vertices),
        shifts: Float64Array.from(shifts),
      };
    };
    const expected: ISample[][] = specs.map(
      (spec, specIndex: number): ISample[] =>
        bakeImplicitInBetweens({
          ...spec,
          sample: (angle: number) => sampleOf(specIndex, angle),
        }),
    );
    for (const maxRanges of [1, 2, 4]) {
      const actual: ISample[][] = bakeImplicitInBetweensBatch(
        specs,
        (requests) => {
          const ranges = partitionImplicitRange(requests.length, maxRanges);
          const out: ({ vertices: Int32Array; shifts: Float64Array } | undefined)[] =
            new Array(requests.length).fill(undefined);
          // Reverse the ranges to check independence from evaluation order.
          for (let c: number = ranges.length - 1; c >= 0; --c) {
            const range = ranges[c]!;
            for (let i: number = range.start; i < range.end; ++i)
              out[i] = sampleOf(requests[i]!.specIndex, requests[i]!.angle);
          }
          return out as { vertices: Int32Array; shifts: Float64Array }[];
        },
      );
      assert.equal(actual.length, expected.length);
      for (let s: number = 0; s < expected.length; ++s) {
        assert.equal(actual[s]!.length, expected[s]!.length);
        for (let k: number = 0; k < expected[s]!.length; ++k) {
          assert.equal(actual[s]![k]!.angle, expected[s]![k]!.angle);
          assertSameProjection(expected[s]![k]!, actual[s]![k]!);
        }
      }
    }
  });

  test("a seam distance runs along the edges of a strip, over seam copies, and ends below the wider support", (): void => {
    const read = (radius: number, self: number): Map<number, number> | null =>
      prepareImplicitRegionIndex({ ...buildTestSeamStrip(), regions: stripFields(radius) })
        .geodesicToPartner(self, 1 - self);
    // The third column has edges of one metre over the seam, and each column before it lies a metre farther.
    const near: [number, number][] = [[4, 1], [5, 1], [2, 2], [3, 2], [10, 2], [11, 2]];
    assert.deepEqual(read(1.6, 0), new Map([...near, [0, 3], [1, 3]]));
    // Three metres are not less than twice the wider radius.
    assert.deepEqual(read(1.5, 0), new Map(near));
    assert.deepEqual(read(1.6, 1), new Map([[6, 1], [7, 1], [8, 2], [9, 2]]));
    assert.equal(read(0.5, 0), null);
  });

  test("the surface, the seam distances and the rings of a region share one join of its seam copies", (): void => {
    const strip = buildTestSeamStrip();
    let reads: number = 0;
    const restPositions: number[] = new Proxy(strip.restPositions, {
      get(target: number[], key: string | symbol): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    type Index = ReturnType<typeof prepareImplicitRegionIndex>;
    const parts: readonly ((index: Index) => unknown)[] = [
      (index) => index.restSurfaceOf(0),
      (index) => index.geodesicToPartner(0, 1),
      (index) => index.regionRingsOf!(0),
    ];
    const count = (asked: typeof parts): number => {
      reads = 0;
      const index: Index = prepareImplicitRegionIndex({ ...strip, restPositions, regions: stripFields(1.6) });
      for (const ask of asked) assert.notEqual(ask(index), null);
      return reads;
    };
    // Each part alone joins the eight vertices of the region by their three coordinates. Together they do so once.
    const join: number = 3 * 8;
    const alone: number[] = parts.map((part) => count([part]));
    const sum: number = alone.reduce((total, one) => total + one, 0);
    for (const one of alone) assert.ok(one > join);
    assert.equal(count(parts), sum - 2 * join);
    assert.equal(count([...parts].reverse()), sum - 2 * join);
    assert.equal(count([...parts, ...parts]), sum - 2 * join);
  });

  test("scans the triangle index buffer once across multiple geodesicToPartner queries", (): void => {
    const world: ReturnType<typeof fixture> = fixture(0.01);
    const rawIndices: number[] = Array.from(world.input.indices!);
    // Connect two nearby vertices across regions 0 and 1 within maxDist so geodesicToPartner exercises seam extraction.
    const capCount: number = world.input.restPositions.length / 6;
    let bestA: number = 0;
    let bestB: number = capCount;
    let bestD2: number = Infinity;
    for (let a: number = 0; a < capCount; ++a) {
      const ax: number = world.input.restPositions[3 * a]!;
      const ay: number = world.input.restPositions[3 * a + 1]!;
      const az: number = world.input.restPositions[3 * a + 2]!;
      for (let b: number = capCount; b < 2 * capCount; ++b) {
        const dx: number = ax - world.input.restPositions[3 * b]!;
        const dy: number = ay - world.input.restPositions[3 * b + 1]!;
        const dz: number = az - world.input.restPositions[3 * b + 2]!;
        const d2: number = dx * dx + dy * dy + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestA = a;
          bestB = b;
        }
      }
    }
    const partnerA: number = bestA + 1 < capCount ? bestA + 1 : bestA - 1;
    rawIndices.push(bestA, partnerA, bestB);
    let indexReads: number = 0;
    const countedIndices: ArrayLike<number> = new Proxy<number[]>(rawIndices, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) indexReads += 1;
        return Reflect.get(target, prop);
      },
    });
    const shared: ReturnType<typeof prepareImplicitRegionIndex> =
      prepareImplicitRegionIndex({
      regions: world.input.regions,
      restPositions: world.input.restPositions,
      vertexRegions: world.input.vertexRegions,
      indices: countedIndices,
      restNormals: world.input.restNormals,
    });
    assert.equal(indexReads, 0);
    const g01: Map<number, number> | null = shared.geodesicToPartner(0, 1);
    const g10: Map<number, number> | null = shared.geodesicToPartner(1, 0);
    const t0: Int32Array | null = shared.regionTrisOf(0);
    const t1: Int32Array | null = shared.regionTrisOf(1);
    assert.ok(g01 !== null && g10 !== null && t0 !== null && t1 !== null);
    const seams: Int32Array = shared.seamTriangles!();
    assert.deepEqual(seams.slice(-3), Int32Array.of(bestA, partnerA, bestB));
    assert.equal(shared.seamTriangles!(), seams);
    // Exact two-pass count-and-fill scan inside scanTriangles(), zero rescans per partner pair.
    assert.equal(indexReads, 2 * rawIndices.length);
  });

  test("a face between two copies of a corner leaves a closed region closed, and a missing face opens it", (): void => {
    const field: IAutoMovieImplicitRegion = {
      centres: [0, 0, 0], alphas: [1], betas: [0, 0, 0], radius: 1, bounds: [-1, -1, -1, 1, 1, 1],
    };
    // The last corner is a copy of the first one, a rounding away. The last face has no area and joins the two.
    const faces: readonly number[][] = [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 4, 3], [0, 4, 1]];
    const isOpen = (kept: readonly number[][]): boolean =>
      prepareImplicitRegionIndex({
        regions: [field], vertexRegions: [0, 0, 0, 0, 0], indices: kept.flat(), deviation: 0.1,
        restPositions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 2 ** -24, 0, 0],
      }).restSurfaceOf(0)!.open;
    assert.equal(isOpen(faces), false);
    assert.equal(isOpen(faces.slice(0, 4)), false);
    assert.equal(isOpen(faces.slice(1)), true);
  });
});

/* ------------------------------------------------------------------ */
/* Oracle: the pre-#5150 map-based implementation, kept verbatim as the */
/* equivalence reference of the zero-allocation merge rewrite.          */
/* ------------------------------------------------------------------ */

interface IOracleSample {
  angle: number;
  vertices: Int32Array;
  shifts: Float64Array;
}

interface IOracleInterval {
  low: IOracleSample;
  middle: IOracleSample;
  high: IOracleSample;
  left: IOracleSample;
  right: IOracleSample;
  error: number;
}

function oracleDeviation(
  low: IOracleSample,
  high: IOracleSample,
  share: number,
  inner: IOracleSample,
): number {
  const sum: Map<number, number[]> = new Map();
  for (const [source, weight] of [
    [low, 1 - share],
    [high, share],
    [inner, -1],
  ] as const)
    source.vertices.forEach((v: number, at: number): void => {
      const entry: number[] = sum.get(v) ?? [0, 0, 0];
      for (let k: number = 0; k < 3; ++k)
        entry[k] = entry[k]! + weight * source.shifts[3 * at + k]!;
      sum.set(v, entry);
    });
  let worst: number = 0;
  for (const entry of sum.values())
    worst = Math.max(worst, Math.hypot(entry[0]!, entry[1]!, entry[2]!));
  return worst;
}

function oracleOnsetKinkError(
  s0: IOracleSample,
  s1: IOracleSample,
  s2: IOracleSample,
  s3: IOracleSample,
  s4: IOracleSample,
): number {
  const mags: Map<number, number>[] = [s0, s1, s2, s3, s4].map(
    (s: IOracleSample): Map<number, number> => {
      const m: Map<number, number> = new Map();
      s.vertices.forEach((v: number, at: number): void => {
        m.set(
          v,
          Math.hypot(
            s.shifts[3 * at]!,
            s.shifts[3 * at + 1]!,
            s.shifts[3 * at + 2]!,
          ),
        );
      });
      return m;
    },
  );
  let worst: number = 0;
  for (const [v, h] of mags[4]!) {
    if ((mags[0]!.get(v) ?? 0) > 0 || !(h > 0)) continue;
    const y1: number = mags[1]!.get(v) ?? 0;
    const y2: number = mags[2]!.get(v) ?? 0;
    const y3: number = mags[3]!.get(v) ?? 0;
    if (y2 === 0 && y3 > 0 && h > y3) {
      const tStar: number = 0.75 - (0.25 * y3) / (h - y3);
      if (tStar > 0.5 && tStar < 0.75) worst = Math.max(worst, tStar * h);
    } else if (y1 === 0 && y2 > 0 && y3 > y2) {
      const tStar: number = 0.5 - (0.25 * y2) / (y3 - y2);
      if (tStar > 0.25 && tStar < 0.5) worst = Math.max(worst, tStar * h);
    } else if (y3 === 0) {
      worst = Math.max(worst, 0.875 * h);
    }
  }
  for (const [v, h] of mags[0]!) {
    if ((mags[4]!.get(v) ?? 0) > 0 || !(h > 0)) continue;
    const y1: number = mags[1]!.get(v) ?? 0;
    const y2: number = mags[2]!.get(v) ?? 0;
    const y3: number = mags[3]!.get(v) ?? 0;
    if (y2 === 0 && y1 > 0 && h > y1) {
      const tStar: number = 0.25 + (0.25 * y1) / (h - y1);
      if (tStar > 0.25 && tStar < 0.5) worst = Math.max(worst, (1 - tStar) * h);
    } else if (y3 === 0 && y2 > 0 && y1 > y2) {
      const tStar: number = 0.5 + (0.25 * y2) / (y1 - y2);
      if (tStar > 0.5 && tStar < 0.75) worst = Math.max(worst, (1 - tStar) * h);
    } else if (y1 === 0) {
      worst = Math.max(worst, 0.875 * h);
    }
  }
  return worst;
}

function bakeReference(input: {
  from: number;
  to: number;
  tolerance: number;
  limit: number;
  sample: (angle: number) => { vertices: Int32Array; shifts: Float64Array };
}): ISample[] {
  const { from, to, tolerance, limit } = input;
  function sample(angle: number): IOracleSample {
    return { angle, ...input.sample(angle) };
  }
  function measure(
    low: IOracleSample,
    middle: IOracleSample,
    high: IOracleSample,
  ): IOracleInterval {
    const left: IOracleSample = sample((low.angle + middle.angle) / 2);
    const right: IOracleSample = sample((middle.angle + high.angle) / 2);
    return {
      low,
      middle,
      high,
      left,
      right,
      error: Math.max(
        oracleDeviation(low, high, 0.25, left),
        oracleDeviation(low, high, 0.5, middle),
        oracleDeviation(low, high, 0.75, right),
        oracleOnsetKinkError(low, left, middle, right, high),
      ),
    };
  }
  const first: IOracleSample = sample(from);
  const last: IOracleSample = sample(to);
  const kept: IOracleSample[] = [first, last];
  const pending: IOracleInterval[] =
    limit > 2 ? [measure(first, sample((from + to) / 2), last)] : [];
  for (;;) {
    let worst: number = 0;
    for (let i: number = 1; i < pending.length; ++i)
      if (pending[i]!.error > pending[worst]!.error) worst = i;
    const interval: IOracleInterval | undefined = pending[worst];
    if (
      interval === undefined ||
      interval.error <= tolerance ||
      kept.length >= limit
    )
      break;
    pending.splice(worst, 1);
    kept.push(interval.middle);
    if (kept.length < limit)
      pending.push(
        measure(interval.low, interval.left, interval.middle),
        measure(interval.middle, interval.right, interval.high),
      );
  }
  return kept.sort(
    (a: IOracleSample, b: IOracleSample): number => a.angle - b.angle,
  );
}
