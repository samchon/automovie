import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { create } from "./create";

describe("create", () => {
  test("stores the components in x, y, z, w order", () => {
    assert.deepEqual(create(1, 2, 3, 4), { x: 1, y: 2, z: 3, w: 4 });
  });
});
