import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { toTuple } from "./toTuple";

describe("toTuple", () => {
  test("lists x, y and z", () => {
    assert.deepStrictEqual(toTuple({ x: 1, y: -0, z: 3 }), [1, -0, 3]);
  });
});
