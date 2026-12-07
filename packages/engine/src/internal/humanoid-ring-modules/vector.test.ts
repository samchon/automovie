import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { vector } from "./vector";

describe("vector", (): void => {
  test("reads a tuple as x, y and z in order", (): void => {
    assert.deepEqual(vector([1, -2, 0.5]), { x: 1, y: -2, z: 0.5 });
  });
});
