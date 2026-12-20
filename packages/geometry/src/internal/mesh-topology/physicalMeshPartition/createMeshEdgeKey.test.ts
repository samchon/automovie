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

  test("refuses a negative or unsafe population", () => {
    assert.throws(() => createMeshEdgeKey(-1), /nonnegative safe vertex count/);
    assert.throws(() => createMeshEdgeKey(2 ** 53), /nonnegative safe vertex count/);
    assert.throws(() => createMeshEdgeKey(Number.MAX_SAFE_INTEGER + 1), /nonnegative safe vertex count/);
  });
});
