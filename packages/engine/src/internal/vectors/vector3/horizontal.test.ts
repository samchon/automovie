import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { horizontal } from "./horizontal";

describe("horizontal", () => {
  test("drops the vertical component", () => {
    assert.deepStrictEqual(horizontal({ x: 1, y: 2, z: 3 }), { x: 1, y: 0, z: 3 });
  });
});
