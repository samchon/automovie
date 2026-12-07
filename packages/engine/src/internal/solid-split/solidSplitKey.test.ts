import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { solidSplitKey } from "./solidSplitKey";

describe("solidSplitKey", () => {
  test("names a vector by its exact coordinates", () => {
    assert.equal(solidSplitKey({ x: 1, y: -0.5, z: 2 }), "1,-0.5,2");
  });
});
