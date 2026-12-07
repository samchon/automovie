import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { decaySubdivisionSharpness } from "./decaySubdivisionSharpness";

describe("decaySubdivisionSharpness", () => {
  test("lowers a semi-sharp crease by one per level and keeps an infinitely sharp one", () => {
    assert.deepEqual([0, 0.5, 1, 2.5, 9.5, 10, 12].map(decaySubdivisionSharpness), [0, 0, 0, 1.5, 8.5, 10, 10]);
  });
});
