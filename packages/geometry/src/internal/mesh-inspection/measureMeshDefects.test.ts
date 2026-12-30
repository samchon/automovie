import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { measureMeshDefects } from "./measureMeshDefects";

const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const CUBE: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => (Math.floor(at / 3) >> at % 3) & 1);

describe("measureMeshDefects", () => {
  test("finds nothing on a closed outward cube and three open edges on a lone triangle", () => {
    assert.deepEqual(measureMeshDefects({ positions: CUBE, indices: CUBE_INDICES }), []);
    assert.deepEqual(measureMeshDefects({ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: null }), [
      { kind: "open", vertices: [0, 1] },
      { kind: "open", vertices: [1, 2] },
      { kind: "open", vertices: [2, 0] },
    ]);
  });

  test("lists each edge of a flipped cube face once, at that face, in its own traversal", () => {
    assert.deepEqual(measureMeshDefects({ positions: CUBE, indices: [0, 3, 2, ...CUBE_INDICES.slice(3)] }), [
      { kind: "inconsistent", vertices: [0, 3] },
      { kind: "inconsistent", vertices: [3, 2] },
      { kind: "inconsistent", vertices: [2, 0] },
    ]);
  });

  test("names a fin edge non-manifold at its first triangle", () => {
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1];
    assert.deepEqual(measureMeshDefects({ positions, indices: [0, 1, 2, 1, 0, 3, 0, 1, 4] }), [
      { kind: "non-manifold", vertices: [0, 1] },
      { kind: "open", vertices: [1, 2] },
      { kind: "open", vertices: [2, 0] },
      { kind: "open", vertices: [0, 3] },
      { kind: "open", vertices: [3, 1] },
      { kind: "open", vertices: [1, 4] },
      { kind: "open", vertices: [4, 0] },
    ]);
  });

  test("keeps a welded-degenerate triangle out of the edge table and flags slivers above the limit", () => {
    // Vertex 3 stands at vertex 0.
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0];
    assert.deepEqual(measureMeshDefects({ positions, indices: [0, 1, 3] }), [{ kind: "degenerate", vertices: [0, 1, 3] }]);
    // Right isosceles legs 1 have aspect 2.
    assert.deepEqual(measureMeshDefects({ positions, indices: [0, 1, 2] }, { sliver: 1.5 })[0], { kind: "sliver", vertices: [0, 1, 2] });
    assert.equal(measureMeshDefects({ positions, indices: [0, 1, 2] }, { sliver: 2 }).length, 3);
  });

  test("reads the same sliver and open edges from typed buffers, any scale and a collinear triangle", () => {
    const defects = [
      { kind: "sliver", vertices: [0, 1, 2] },
      { kind: "open", vertices: [0, 1] },
      { kind: "open", vertices: [1, 2] },
      { kind: "open", vertices: [2, 0] },
    ];
    assert.deepStrictEqual(
      measureMeshDefects({ positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), indices: new Uint16Array([0, 1, 2]) }, { sliver: 1.5 }),
      defects,
    );
    // The aspect is dimensionless, so legs of 1e160 or 1e-180 keep it at 2.
    for (const edge of [1e160, 1e-180])
      assert.deepStrictEqual(measureMeshDefects({ positions: [0, 0, 0, edge, 0, 0, 0, edge, 0], indices: null }, { sliver: 1.5 }), defects);
    // A weld distance of its own joins corners a tenth apart.
    assert.deepStrictEqual(measureMeshDefects({ positions: [0, 0, 0, 1, 0, 0, 0, 0.1, 0], indices: null }, { weld: 0.2 }), [{ kind: "degenerate", vertices: [0, 1, 2] }]);
    // A collinear triangle has infinite aspect, still a sliver.
    assert.deepStrictEqual(measureMeshDefects({ positions: [0, 0, 0, 1, 0, 0, 2, 0, 0], indices: null }, { sliver: 3 }), defects);
    assert.deepStrictEqual(measureMeshDefects({ positions: [], indices: [] }), []);
  });

  test("measures the largest coordinates and refuses a foreign index and an option at or below zero", () => {
    const triangle: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    // Beside a corner this far away the other two part by less than its rounding.
    assert.deepEqual(measureMeshDefects({ positions: [Number.MAX_VALUE, ...triangle.slice(1)], indices: [0, 1, 2] }), [{ kind: "degenerate", vertices: [0, 1, 2] }]);
    assert.throws(() => measureMeshDefects({ positions: triangle, indices: [3, 1, 2] }), /at corner 0/);
    for (const invalid of [0, -1])
      for (const options of [{ weld: invalid }, { sliver: invalid }])
        assert.throws(() => measureMeshDefects({ positions: triangle, indices: [0, 1, 2] }, options), /is not a positive/);
  });

  test("refuses malformed buffers, options and indices", () => {
    assert.throws(() => measureMeshDefects({ positions: [0, 0, 0, 1], indices: null }), /whole xyz triples/);
    assert.throws(() => measureMeshDefects({ positions: CUBE, indices: [0, 1] }), /not in threes/);
    assert.throws(() => measureMeshDefects({ positions: CUBE.slice(0, 9), indices: null }, { weld: 0 }), /positive distance/);
    assert.throws(() => measureMeshDefects({ positions: CUBE.slice(0, 9), indices: null }, { sliver: 0 }), /positive aspect/);
    assert.throws(() => measureMeshDefects({ positions: CUBE, indices: [0, 1, 8] }), /not one of the 8 vertices/);
  });

  test("checks all corner identities before visiting the topology or welding positions", () => {
    let reads = 0;
    const positions = new Proxy(CUBE, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    for (const bad of [1.5, NaN, -1, 8]) {
      assert.throws(() => measureMeshDefects({ positions, indices: [0, 1, 2, 1, 2, bad] }), /corner 5/);
      assert.equal(reads, 0);
    }
    assert.deepEqual(measureMeshDefects({ positions, indices: CUBE_INDICES }), []);
    assert.ok(reads > 0);
  });

  test("refuses fractional and non-numeric vertex indices instead of looping in edge interning", () => {
    const triangle: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    assert.throws(() => measureMeshDefects({ positions: triangle, indices: [0, 1, 1.5] }), /index 1\.5 at corner 2 is not one of the 3 vertices/);
    assert.throws(() => measureMeshDefects({ positions: triangle, indices: [0, 1, 0 / 0] }), /at corner 2 is not one of the 3 vertices/);
    assert.throws(() => measureMeshDefects({ positions: triangle, indices: [0, 1, Infinity] }), /at corner 2 is not one of the 3 vertices/);
    assert.throws(() => measureMeshDefects({ positions: triangle, indices: [0, 1, 2] }, { weld: 0 / 0 }), /positive distance/);
    assert.throws(() => measureMeshDefects({ positions: triangle, indices: [0, 1, 2] }, { sliver: 0 / 0 }), /positive aspect/);
    // Positive control: integer corner indices (including -0) still return the 3 open edges.
    assert.equal(measureMeshDefects({ positions: triangle, indices: [-0, 1, 2] }).length, 3);
  });
});
