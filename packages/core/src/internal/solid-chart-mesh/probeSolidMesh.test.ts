import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshIncidence,
} from "@automovie/interface";


import { solidMeshPlanComponents } from "../solid-mesh/solidMeshPlanComponents";
import type { ISolidMeshProbeIndex } from "./ISolidMeshProbeIndex";
import { prepareSolidMeshProbeIndex } from "./prepareSolidMeshProbeIndex";
import { probeSolidMesh } from "./probeSolidMesh";

describe("probeSolidMesh", () => {
  test("finds an interior mesh probe when one edge corridor is a single ULP wide", () => {
    const upper: number = 1 + 2 ** -52;
    const walk: IAutoMovieSolidMeshIncidence.IWalk = {
      vertices: [0, 1, 2, 3], lifts: [0, 0, 0, 0], winding: 0,
    };
    for (const sliver of [false, true]) {
      const vertices = new Map<number, AutoMovieVector2Tuple>([
        [0, [0, 1]], [1, [1, 1]], [2, [1, 2]], [3, [0, 2]],
      ]);
      const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [
        { a: 0, b: 1, turn: 0 },
        { a: 1, b: 2, turn: 0 },
        { a: 2, b: 3, turn: 0 },
        { a: 3, b: 0, turn: 0 },
      ];
      if (sliver) {
        vertices.set(4, [0.25, upper]);
        vertices.set(5, [0.75, upper]);
        edges.push({ a: 4, b: 5, turn: 0 });
      }
      const probe = probeSolidMesh(vertices, edges, walk, undefined);
      if (!probe.success) assert.fail(readGeometryFailureReason(probe));
      const [x, y] = probe.value;
      assert.ok(x > 0 && x < 1 && y > 1 && y < 2);
      if (sliver && x >= 0.25 && x <= 0.75) assert.ok(y > upper);
    }
  });

  test("ignores a 1-ULP periodic neighbor edge whose lifted endpoints collapse in binary64", () => {
    const period: number = 2 * Math.PI;
    // Two vertices 1 ULP apart near pi whose +2pi periodic images round to the same binary64 number.
    const yA: number = Math.PI;
    const yB: number = (period * 208) / 416;
    assert.notEqual(yA, yB);
    assert.equal(yA + period, yB + period);
    const vertices = new Map<number, AutoMovieVector2Tuple>([
      [0, [0, 0]],
      [1, [1, 0]],
      [2, [1, 1]],
      [3, [0, 1]],
      [4, [0.5, yA]],
      [5, [0.5, yB]],
    ]);
    const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [
      { a: 0, b: 1, turn: 0 },
      { a: 1, b: 2, turn: 0 },
      { a: 2, b: 3, turn: 0 },
      { a: 3, b: 0, turn: 0 },
      { a: 4, b: 5, turn: 0 },
    ];
    const walk: IAutoMovieSolidMeshIncidence.IWalk = {
      vertices: [0, 1, 2, 3],
      lifts: [0, 0, 0, 0],
      winding: 0,
    };
    const probe = probeSolidMesh(vertices, edges, walk, period);
    if (!probe.success) assert.fail(readGeometryFailureReason(probe));
    const [x, y] = probe.value;
    assert.ok(Number.isFinite(x) && Number.isFinite(y));
    assert.ok(x > 0 && x < 1 && y > 0 && y < 1);
  });

  test("matches unindexed probeSolidMesh bitwise when given a pre-built ISolidMeshProbeIndex", (): void => {
    const period: number = 2 * Math.PI;
    const vertices: Map<number, AutoMovieVector2Tuple> = new Map();
    const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [];
    // Build a 24-edge periodic arrangement with a long spanning chord and narrow slivers.
    const cols: number = 8;
    for (let c: number = 0; c < cols; ++c) {
      vertices.set(c * 2, [c * 0.25, 0.2 + 0.05 * (c % 3)]);
      vertices.set(c * 2 + 1, [c * 0.25, 1.4 - 0.04 * (c % 2)]);
    }
    for (let c: number = 0; c + 1 < cols; ++c) {
      edges.push({ a: c * 2, b: (c + 1) * 2, turn: 0 });
      edges.push({ a: (c + 1) * 2 + 1, b: c * 2 + 1, turn: 0 });
    }
    edges.push({ a: 0, b: 1, turn: 0 });
    edges.push({ a: (cols - 1) * 2, b: (cols - 1) * 2 + 1, turn: 0 });
    // Add an interior obstacle bar spanning multiple u columns.
    vertices.set(100, [0.1, 0.65]);
    vertices.set(101, [1.6, 0.72]);
    edges.push({ a: 100, b: 101, turn: 0 });
    const index: ISolidMeshProbeIndex | null = prepareSolidMeshProbeIndex(
      vertices,
      edges,
    );
    assert.ok(index !== null);
    const walk: IAutoMovieSolidMeshIncidence.IWalk = {
      vertices: [0, 2, 4, 6, 8, 10, 12, 14, 15, 13, 11, 9, 7, 5, 3, 1],
      lifts: new Array<number>(16).fill(0),
      winding: 0,
    };
    const raw: ReturnType<typeof probeSolidMesh> = probeSolidMesh(
      vertices,
      edges,
      walk,
      period,
    );
    const indexed: ReturnType<typeof probeSolidMesh> = probeSolidMesh(
      vertices,
      edges,
      walk,
      period,
      index,
    );
    assert.deepEqual(indexed, raw);
  });

  test("scales solidMeshPlanComponents vertex lookups linearly with walk count instead of O(W * E)", (): void => {
    function measurePlanGets(cellCount: number): {
      readonly gets: number;
      readonly components: number;
    } {
      const backing: Map<number, AutoMovieVector2Tuple> = new Map();
      const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [];
      for (let i: number = 0; i < cellCount; ++i) {
        const baseId: number = i * 4;
        const u0: number = i * 2;
        const u1: number = u0 + 1;
        backing.set(baseId, [u0, 0]);
        backing.set(baseId + 1, [u1, 0]);
        backing.set(baseId + 2, [u1, 1]);
        backing.set(baseId + 3, [u0, 1]);
        edges.push(
          { a: baseId, b: baseId + 1, turn: 0 },
          { a: baseId + 1, b: baseId + 2, turn: 0 },
          { a: baseId + 2, b: baseId + 3, turn: 0 },
          { a: baseId + 3, b: baseId, turn: 0 },
        );
      }
      let gets: number = 0;
      const counting: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>> = {
        get size(): number {
          return backing.size;
        },
        get(key: number): Readonly<AutoMovieVector2Tuple> | undefined {
          gets += 1;
          return backing.get(key);
        },
        has(key: number): boolean {
          return backing.has(key);
        },
        forEach(
          callbackfn: (
            value: Readonly<AutoMovieVector2Tuple>,
            key: number,
            map: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
          ) => void,
        ): void {
          backing.forEach(
            (value: AutoMovieVector2Tuple, key: number): void =>
              callbackfn(value, key, counting),
          );
        },
        entries(): MapIterator<[number, Readonly<AutoMovieVector2Tuple>]> {
          return backing.entries();
        },
        keys(): MapIterator<number> {
          return backing.keys();
        },
        values(): MapIterator<Readonly<AutoMovieVector2Tuple>> {
          return backing.values();
        },
        [Symbol.iterator](): MapIterator<
          [number, Readonly<AutoMovieVector2Tuple>]
        > {
          return backing[Symbol.iterator]();
        },
      };
      const result: ReturnType<typeof solidMeshPlanComponents> =
        solidMeshPlanComponents(
          counting,
          edges,
          (u: number, v: number): boolean => {
            if (v <= 0 || v >= 1 || u < 0 || u >= cellCount * 2) return false;
            const localU: number = u - Math.floor(u / 2) * 2;
            return localU > 0 && localU < 1;
          },
          undefined,
        );
      if (!result.success) assert.fail(readGeometryFailureReason(result));
      return { gets, components: result.value.length };
    }

    const small: { readonly gets: number; readonly components: number } =
      measurePlanGets(16);
    const large: { readonly gets: number; readonly components: number } =
      measurePlanGets(64);
    assert.equal(small.components, 16);
    assert.equal(large.components, 64);
    // Unindexed O(W * E) probing performs ~24 * N^2 map lookups (~98k at N=64,
    // 16x growth from N=16). With ISolidMeshProbeIndex, map lookups scale ~4x.
    assert.ok(
      large.gets <= 30 * (64 * 4),
      `expected linear probe vertex lookups, got ${large.gets}`,
    );
    assert.ok(
      large.gets / small.gets < 6.5,
      `expected sub-quadratic scaling ratio < 6.5, got ${large.gets / small.gets}`,
    );
  });
});
