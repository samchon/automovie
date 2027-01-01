import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createMeshEdgeKey } from "./createMeshEdgeKey";

describe("createMeshEdgeKey", () => {
  test("encodes a pair in base vertexCount while its square is a safe integer", () => {
    const key = createMeshEdgeKey(10);
    assert.equal(key(3, 7), 37);
    assert.equal(key(7, 3), 73);
    // 94,906,265 squared is the largest square at most 2 ** 53 - 1.
    const largest = createMeshEdgeKey(94906265);
    assert.equal(largest(94906264, 94906264), 94906265 ** 2 - 1);
    assert.equal(createMeshEdgeKey(1)(0, 0), 0);
  });

  test("keeps a delimited pair once the square leaves the safe integers", () => {
    const key = createMeshEdgeKey(94906266);
    assert.equal(key(1, 2), "1/2");
    assert.notEqual(key(1, 2), key(2, 1));
  });

  test("distinguishes ordered pairs that collide at and above the binary64 integer boundary", () => {
    const a = 2 ** 26;
    const b = a + 4;
    const count = 2 ** 27;
    // Base-count packing loses the low bit both at 2^53 and for two
    // increasing edges of the kind used by prepareMeshSheet.
    assert.equal(a * count, 2 ** 53);
    assert.equal(a * count, a * count + 1);
    assert.equal(a * count + b, a * count + (b + 1));
    const pairs = [
      [a, 0], [a, 1], [a, b], [a, b + 1], [b, a], [b + 1, a], [a, b],
    ] as const;
    for (const population of [94_906_265, 94_906_266, count]) {
      const key = createMeshEdgeKey(population);
      for (const [u, v] of pairs) for (const [x, y] of pairs) {
        // Coordinate equality is independent of the representation chosen by the key.
        assert.equal(key(u, v) === key(x, y), u === x && v === y);
        assert.equal(
          key(Math.min(u, v), Math.max(u, v)) === key(Math.min(x, y), Math.max(x, y)),
          (u === x && v === y) || (u === y && v === x),
        );
      }
      const incidence = new Map<number | string, number>();
      for (const [u, v] of [[a, b], [b + 1, a], [b, a]] as const) {
        const edge = key(Math.min(u, v), Math.max(u, v));
        incidence.set(edge, (incidence.get(edge) ?? 0) + 1);
      }
      assert.equal(incidence.size, 2);
      assert.equal(incidence.get(key(a, b)), 2);
      assert.equal(incidence.get(key(a, b + 1)), 1);
    }
  });

  test("refuses a negative or unsafe population", () => {
    assert.throws(() => createMeshEdgeKey(-1), /nonnegative safe vertex count/);
    assert.throws(() => createMeshEdgeKey(2 ** 53), /nonnegative safe vertex count/);
    assert.throws(() => createMeshEdgeKey(Number.MAX_SAFE_INTEGER + 1), /nonnegative safe vertex count/);
  });
});
