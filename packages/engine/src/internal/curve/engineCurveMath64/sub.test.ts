import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { sub } from "./sub";

describe("sub", () => {
  test("subtracts two three-vectors component by component", () => {
    assert.deepEqual(sub([1, 2, 3], [0.5, -2, 4]), [0.5, 4, -1]);
  });
});
