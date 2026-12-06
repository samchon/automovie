import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { interval } from "./interval";

describe("interval", () => {
  const xs: number[] = [0, 1, 3, 6];

  test("selects the later interval at a shared knot", () => {
    assert.equal(interval(xs, 0), 0);
    assert.equal(interval(xs, 0.5), 0);
    assert.equal(interval(xs, 1), 1);
    assert.equal(interval(xs, 2.9), 1);
    assert.equal(interval(xs, 3), 2);
  });

  test("uses an end interval outside the knots", () => {
    assert.equal(interval(xs, -5), 0);
    assert.equal(interval(xs, 6), 2);
    assert.equal(interval(xs, 60), 2);
  });
});
