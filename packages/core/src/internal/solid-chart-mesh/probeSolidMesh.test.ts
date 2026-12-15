import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshIncidence,
} from "@automovie/interface";


import { prepareSolidMeshProbeIndex } from "./prepareSolidMeshProbeIndex";
import type { ISolidMeshProbeIndex } from "./ISolidMeshProbeIndex";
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
});
