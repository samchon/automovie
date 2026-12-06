import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inRange } from "./inRange";

describe("inRange", () => {
  test("admits the closed box", () => {
    assert.ok(inRange(1.2, 1, 0.2));
    assert.ok(inRange(0.8, 1, 0.2));
    assert.ok(!inRange(1.21, 1, 0.2));
  });
  test("admits a boundary missed by roundoff only", () => {
    assert.ok(inRange(0.1 + 0.2, 0, 0.3));
    assert.ok(!inRange(0.3 + 1e-12, 0, 0.3));
  });
});
