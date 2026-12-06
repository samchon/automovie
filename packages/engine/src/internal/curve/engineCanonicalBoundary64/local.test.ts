import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { local } from "./local";
import { phase } from "./phase";

describe("local", () => {
  test("inverts interior phases in either direction", () => {
    assert.equal(local(0, 1, { value: 0.5, key: "d:1p-1" }), 0.5);
    assert.equal(local(1, 0, { value: 0.75, key: "d:3p-2" }), 0.25);
    const half = { value: 0, key: "d:1p-1075" };
    assert.equal(local(0, Number.MIN_VALUE, half), 0.5);
    assert.equal(local(Number.MIN_VALUE, 0, half), 0.5);
  });
  test("returns exact endpoints as 0 and 1", () => {
    assert.equal(local(0.25, 0.75, { value: 0.25, key: "d:1p-2" }), 0);
    assert.equal(local(0.25, 0.75, { value: 0.75, key: "d:3p-2" }), 1);
  });
  test("round-trips a key whose view coincides with an endpoint", () => {
    const t: number = 2 ** -60;
    assert.equal(local(1, 0.5, phase(1, 0.5, t)), t);
  });
  test("refuses disagreeing views and phases outside the interval", () => {
    assert.throws(
      () => local(0, 1, { value: 0.75, key: "d:1p-1" }),
      /key and numeric value disagree/,
    );
    assert.throws(
      () => local(0.25, 0.75, { value: 0.875, key: "d:7p-3" }),
      /outside the directed interval/,
    );
    assert.throws(
      () => local(0, 2, { value: 0.5, key: "d:1p-1" }),
      /\[0,1\]/,
    );
  });
  test("refuses an interior inverse that rounds to an endpoint", () => {
    // 2^-1075 / 1 ties to even zero.
    assert.throws(
      () => local(0, 1, { value: 0, key: "d:1p-1075" }),
      /collapses to an endpoint/,
    );
  });
});
