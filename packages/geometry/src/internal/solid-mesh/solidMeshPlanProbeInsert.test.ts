import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSolidMeshConstraints } from "@automovie/interface";

import type { ISolidMeshProbeIndex } from "../solid-chart-mesh/ISolidMeshProbeIndex";
import { prepareSolidMeshProbeIndex } from "../solid-chart-mesh/prepareSolidMeshProbeIndex";
import { solidMeshPlanProbeInsert } from "./solidMeshPlanProbeInsert";

/* A 16 x 16 square ring of 64 unit edges, IDs counterclockwise from (0, 0), and vertex 64 on no edge. */
function square(): {
  vertices: Map<number, readonly [number, number]>;
  edges: IAutoMovieSolidMeshConstraints.ISegment[];
} {
  const vertices: Map<number, readonly [number, number]> = new Map();
  for (let k: number = 0; k < 16; k++) {
    vertices.set(k, [k, 0]);
    vertices.set(16 + k, [16, k]);
    vertices.set(32 + k, [16 - k, 16]);
    vertices.set(48 + k, [0, 16 - k]);
  }
  vertices.set(64, [8, 8]);
  const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [];
  for (let k: number = 0; k < 64; k++) edges.push({ a: k, b: (k + 1) % 64, turn: 0 });
  return { vertices, edges };
}

/* The prepared index of `edges`, which must succeed. */
function prepared(
  vertices: ReadonlyMap<number, readonly [number, number]>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
): ISolidMeshProbeIndex {
  const index: ISolidMeshProbeIndex | null = prepareSolidMeshProbeIndex(vertices, edges);
  assert(index !== null);
  return index;
}

describe("solidMeshPlanProbeInsert", () => {
  test("places each edge where a full preparation sorts it", () => {
    const { vertices, edges } = square();
    let index: ISolidMeshProbeIndex = prepared(vertices, edges);
    for (const edge of [
      { a: 0, b: 32, turn: 0 }, // after the edges whose u minimum is also 0; opens a third block
      { a: 20, b: 28, turn: 0 }, // last, after the other u = 16 edges
      { a: 5, b: 40, turn: 0 }, // between
      { a: 40, b: 5, turn: 2 }, // reversed, with a turn
    ]) {
      const inserted: ISolidMeshProbeIndex | null = solidMeshPlanProbeInsert(vertices, index, edge);
      assert(inserted !== null, JSON.stringify(edge));
      edges.push(edge);
      assert.deepEqual(inserted, prepared(vertices, edges), JSON.stringify(edge));
      index = inserted;
    }
  });

  test("leaves each edge it cannot place to a full preparation", () => {
    const { vertices, edges } = square();
    const index: ISolidMeshProbeIndex = prepared(vertices, edges);
    for (const edge of [
      { a: 0, b: 64, turn: 0 }, // an endpoint not yet indexed
      { a: 0, b: 99, turn: 0 }, // a missing endpoint
      { a: 0, b: 32, turn: 0.5 }, // a turn that is no integer
    ])
      assert.equal(solidMeshPlanProbeInsert(vertices, index, edge), null, JSON.stringify(edge));
    // An index that holds a u minimum that is not finite takes no insertion.
    vertices.set(65, [Infinity, 0]);
    vertices.set(66, [Infinity, 1]);
    const unbounded: ISolidMeshProbeIndex = prepared(vertices, [...edges, { a: 65, b: 66, turn: 0 }]);
    assert.equal(solidMeshPlanProbeInsert(vertices, unbounded, { a: 0, b: 32, turn: 0 }), null);
  });
});
