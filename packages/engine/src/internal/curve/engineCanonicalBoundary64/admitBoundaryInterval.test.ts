import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitBoundaryInterval } from "./admitBoundaryInterval";

describe("admitBoundaryInterval", () => {
  test("admits both directions", () => {
    admitBoundaryInterval(0, 1);
    admitBoundaryInterval(1, 0.25);
  });
  test("refuses equal endpoints, including opposite zeros", () => {
    assert.throws(() => admitBoundaryInterval(0.5, 0.5), /must differ/);
    assert.throws(() => admitBoundaryInterval(0, -0), /must differ/);
  });
  test("refuses an endpoint outside the unit interval first", () => {
    assert.throws(() => admitBoundaryInterval(0, 2), /\[0,1\]/);
    assert.throws(() => admitBoundaryInterval(2, 2), /\[0,1\]/);
  });
});
