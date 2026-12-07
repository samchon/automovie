import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { copy } from "./copy";

describe("copy", () => {
  test("returns an equal fresh vector, keeping negative zero", () => {
    const a = { x: -0, y: 2, z: -3 };
    const copied = copy(a);
    assert.deepStrictEqual(copied, a);
    assert.notEqual(copied, a);
  });
});
