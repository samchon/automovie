import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { unflattenSectionFrame } from "./unflattenSectionFrame";

describe("unflattenSectionFrame", () => {
  test("reads origin, u and v from nine numbers without renormalizing", () => {
    assert.deepEqual(unflattenSectionFrame([1, 2, 3, 0, 0, 2, 0, 3, 0]), {
      origin: [1, 2, 3],
      u: [0, 0, 2],
      v: [0, 3, 0],
    });
  });
});
