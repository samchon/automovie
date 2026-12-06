import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitBoundaryUnit } from "./admitBoundaryUnit";

describe("admitBoundaryUnit", () => {
  test("admits the closed unit interval including signed zero", () => {
    for (const value of [0, -0, 0.5, 1]) admitBoundaryUnit(value);
  });
  test("refuses the nearest values outside it", () => {
    assert.throws(() => admitBoundaryUnit(-Number.MIN_VALUE), /\[0,1\]/);
    assert.throws(() => admitBoundaryUnit(1 + Number.EPSILON), /\[0,1\]/);
  });
});
