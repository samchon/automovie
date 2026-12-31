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
  test("only moving positions allocate a second full surface", () => {
    const Native = Float64Array;
    let bytes = 0;
    globalThis.Float64Array = new Proxy(Native, {
      construct(target, args) {
        const data = Reflect.construct(target, args) as Float64Array;
        if (data.length === SPARSE.positions.length) bytes += data.byteLength;
        return data;
      },
    });
    try {
      const empty = prepareMorphedPositionsBuffer({ ...SPARSE, targets: [] });
      empty([1], undefined, [0]);
      const read = prepareMorphedPositionsBuffer(SPARSE);
      const rest = read(undefined);
      assert.equal(read([0, 0]), rest);
      assert.equal(read([1, 0], undefined, [0]), rest);
      assert.equal(bytes, 2 * rest.byteLength);
      const moved = read([1, 0], undefined, [1]);
      assert.equal(bytes, 3 * rest.byteLength);
      assert.equal(moved[4], 4);
      assert.equal(read([0, 1]), moved);
      assert.equal(bytes, 3 * rest.byteLength);
    } finally {
      globalThis.Float64Array = Native;
    }
  });

  test("a masked subset applies only its own components in target order", () => {
    for (const count of [32, 64]) {
      const positions = new Array<number>(3 * (count + 2)).fill(1);
      const shifts = [2 ** 54, -(2 ** 54), 0.25, ...new Array<number>(count).fill(3)];
      const read = prepareMorphedPositionsBuffer({
        ...SPARSE, positions,
        targets: shifts.map((x, i) => ({
          name: String(i), indices: [i < 3 ? 0 : i - 1], positions: [x, 0, 0], normals: null,
        })),
      });
      const weights = new Array<number>(shifts.length).fill(1);
      const full = read(weights).slice();
      assert.equal(full[0], 0.25);
      const needed = new Uint8Array(count + 2).fill(1);
      needed[2] = 0;
      let reads = 0;
      const measured = new Proxy(weights, {
        get(data, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(data, key);
        },
      });
      const vectors = new Float64Array(positions.length).fill(42);
      const subset = [1, 2, 0];
      for (const sign of [1, -1, 0, 1]) {
        weights[2] = sign;
        reads = 0;
        const selected = read(measured, undefined, subset, needed);
        assert.deepEqual([...selected.slice(0, 6)], [0.25 * sign, 1, 1, 1, 1, 1]);
        assert.equal(reads, 3);
        assert.equal(read(measured, vectors, subset, needed), vectors);
        assert.equal(reads, 6);
        assert.deepEqual([...vectors.slice(0, 6)], [0.25 * sign, 0, 0, 0, 0, 0]);
        assert.ok(vectors.subarray(6).every((x) => x === 42));
      }
      assert.deepEqual(read(weights), full);
      assert.deepEqual(read(undefined), Float64Array.from(positions));
      read(undefined, vectors, [0]);
      assert.deepEqual(vectors.slice(0, 3), new Float64Array(3));
      assert.equal(vectors[6], 42);
    }
  });

  test("the three moving components of a sparse row read one address", () => {
    let reads = 0;
    const indices = [0, 2];
    Object.defineProperty(indices, 1, { get() { ++reads; return 2; } });
    const deltas = Float32Array.of(0, -0, 0, 2, -3, 4);
    const read = prepareMorphedPositionsBuffer({
      ...DENSE, targets: [{ name: "shift", indices, positions: deltas, normals: null }],
    });
    assert.equal(reads, 1);
    deltas.fill(0);
    assert.deepEqual(read([0.25]), Float64Array.of(0, 0, 0, 1, 1, 1, 2.5, 1.25, 3));
    assert.deepEqual(read([-1]), Float64Array.of(0, 0, 0, 1, 1, 1, 0, 5, -2));
    assert.equal(reads, 1);
  });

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
