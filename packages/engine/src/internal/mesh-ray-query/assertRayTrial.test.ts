import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertRayTrial } from "./assertRayTrial";

describe("assertRayTrial", () => {
  test("passes finite trial values and names the triangle whose arithmetic overflowed", () => {
    assertRayTrial(Number.MAX_VALUE, -Number.MAX_VALUE, 0, 0);
    assert.throws(() => assertRayTrial(0, Infinity, 0, 4), /overflows for triangle 4/);
    assert.throws(() => assertRayTrial(0, 0, -Infinity, 9), /overflows for triangle 9/);
  });
});
