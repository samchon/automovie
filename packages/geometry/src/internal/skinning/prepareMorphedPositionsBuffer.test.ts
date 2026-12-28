import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { prepareMorphedPositionsBuffer } from "./prepareMorphedPositionsBuffer";

// Three vertices; one target moves the second and third, the other the first.
const DENSE: IAutoMovieMesh = {
  positions: [0, 0, 0, 1, 1, 1, 2, 2, 2],
  normals: null,
  uvs: null,
  indices: null,
  skin: null,
  targets: [
    { name: "lift", positions: [0, 0, 0, 0, 3, 0, 0, 0, -1], normals: null },
    { name: "push", positions: [2, 0, 0, 0, 0, 0, 0, 0, 0], normals: null },
  ],
};
const SPARSE: IAutoMovieMesh = {
  ...DENSE,
  targets: [
    { name: "lift", indices: [1, 2], positions: [0, 3, 0, 0, 0, -1], normals: null },
    { name: "push", indices: [0], positions: [2, 0, 0], normals: null },
  ],
};

describe("prepareMorphedPositionsBuffer", () => {
  test("successive sparse poses copy no disconnected rest rows into the working buffer", () => {
    for (const extra of [341, 682]) {
      const rest = [...SPARSE.positions, ...new Array<number>(3 * extra).fill(7)];
      const read = prepareMorphedPositionsBuffer({ ...SPARSE, positions: rest });
      const working = read([1]);
      let copied = 0;
      const write = working.set.bind(working);
      Object.defineProperty(working, "set", {
        value(source: ArrayLike<number>, offset = 0): void {
          copied += Math.max(0, offset + source.length - 9);
          write(source, offset);
        },
      });
      for (const weights of [[0, 1], [1], [-0.25, 0.5], [0, 1]]) {
        const expected = Float64Array.from(rest);
        expected[0] = 2 * (weights[1] ?? 0);
        expected[4] = 1 + 3 * weights[0]!;
        expected[8] = 2 - weights[0]!;
        const result = read(weights);
        assert.equal(result, working);
        assert.deepEqual(result, expected);
        assert.deepEqual(read(undefined), Float64Array.from(rest));
      }
      assert.equal(copied, 0);
    }
  });

  for (const count of [7, 4097])
    test(`overlapping sparse rows retain target order and clear every previous displacement at ${count} points`, (): void => {
      const last = count - 1;
      const positions = Array.from({ length: 3 * count }, (_, i) => (i % 17) / 16 - 0.5);
      const rows = [
        { indices: [0, last], positions: [0.5, -1, 0, 1, 0, -2] },
        { indices: [0, 2, last], positions: [-2, 3, 0, -1, 0, 2, 1, 0, 0] },
        { indices: [], positions: [] },
        { indices: [0, 2], positions: [0.1, -0.125, 0, 1, 0, -2] },
      ];
      const reads = { indices: 0, positions: 0 };
      const sparse = prepareMorphedPositionsBuffer({
        ...DENSE, positions,
        targets: rows.map((row, i) => ({
          name: String(i), normals: null,
          get indices() { ++reads.indices; return row.indices; },
          get positions() { ++reads.positions; return row.positions; },
        })),
      });
      const dense = prepareMorphedPositionsBuffer({
        ...DENSE, positions,
        targets: rows.map((row, i) => {
          const field = new Array<number>(positions.length).fill(0);
          row.indices.forEach((v, j) => field.splice(3 * v, 3, ...row.positions.slice(3 * j, 3 * j + 3)));
          return { name: String(i), normals: null, positions: field };
        }),
      });
      const prepared = { ...reads };
      assert.ok(prepared.positions > 0 && prepared.indices > 0);
      const vectors = new Float64Array(positions.length);
      for (const weights of [
        [1, 0.25, 0, -0.3], [0, 0.125], [0, 0, 1], [], [1], [0, 0, 0, 0.5], [1, 0.25, 0, -0.3],
      ]) {
        const expected = Float64Array.from(positions);
        const offsets = new Float64Array(positions.length);
        rows.forEach((row, i) => row.indices.forEach((v, k) => {
          for (let axis = 0; axis < 3; ++axis) {
            const shift = (weights[i] ?? 0) * row.positions[3 * k + axis]!;
            expected[3 * v + axis]! += shift;
            offsets[3 * v + axis]! += shift;
          }
        }));
        const read = sparse(weights);
        assert.deepEqual(read, expected);
        assert.deepEqual(dense(weights), expected);
        vectors.fill(42);
        assert.deepEqual(sparse(weights, vectors), offsets);
        assert.deepEqual(read, expected);
        assert.deepEqual(reads, prepared);
      }
    });

  test("keeps a displacement separate from the driven positions", (): void => {
    for (const mesh of [DENSE, SPARSE]) {
      const read: ReturnType<typeof prepareMorphedPositionsBuffer> =
        prepareMorphedPositionsBuffer(mesh);
      const points: Float64Array = read([1]);
      const vectors: Float64Array = new Float64Array(9).fill(1);
      assert.equal(read([-0.5, 0.25], vectors), vectors);
      assert.deepEqual([...vectors], [0.5, 0, 0, 0, -1.5, 0, 0, 0, 0.5]);
      assert.deepEqual(read(undefined, vectors), new Float64Array(9));
      assert.deepEqual([...points], [0, 0, 0, 1, 4, 1, 2, 2, 1]);
    }
  });

  test("a sparse target adds its deltas at its listed vertices, as its dense form does", () => {
    const sparse = prepareMorphedPositionsBuffer(SPARSE);
    const dense = prepareMorphedPositionsBuffer(DENSE);
    assert.deepEqual([...sparse([0.5, 0.25])], [0.5, 0, 0, 1, 2.5, 1, 2, 2, 1.5]);
    assert.deepEqual([...sparse([0.5, 0.25])], [...dense([0.5, 0.25])]);
    assert.deepEqual([...sparse([0, 1])], [...dense([0, 1])]);
  });

  test("returns the rest positions when no listed target has weight", () => {
    const morphed = prepareMorphedPositionsBuffer(SPARSE);
    assert.deepEqual([...morphed(undefined)], DENSE.positions);
    assert.deepEqual([...morphed([0, undefined])], DENSE.positions);
  });
});
