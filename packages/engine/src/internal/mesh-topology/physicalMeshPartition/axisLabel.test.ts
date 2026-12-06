import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { axisLabel } from "./axisLabel";

describe("axisLabel", () => {
  test("labels a coordinate by its nanometre grid index", () => {
    assert.equal(axisLabel(1.5), "1500000000");
    // 0.4 nm rounds to the origin's cell, and 0.6 nm to the next.
    assert.equal(axisLabel(4e-10), "0");
    assert.equal(axisLabel(6e-10), "1");
  });

  test("gives both signed zeros the one zero label", () => {
    assert.equal(axisLabel(-0), "0");
    assert.equal(axisLabel(-1e-10), "0");
  });

  test("labels a coordinate past the safe grid by its exact value", () => {
    // 1e7 m is 1e16 nm, beyond 2 ** 53.
    assert.equal(axisLabel(1e7), "=10000000");
    assert.equal(axisLabel(-1e7), "=-10000000");
  });
});
