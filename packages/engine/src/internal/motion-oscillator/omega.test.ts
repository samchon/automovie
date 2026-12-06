import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { omega } from "./omega";

describe("omega", () => {
  test("converts hertz to radians per second", () => {
    assert.equal(omega({ frequency: 1.5, damping: 0 }), 3 * Math.PI);
  });

  test("refuses a non-positive frequency and a negative damping ratio", () => {
    assert.throws(() => omega({ frequency: 0, damping: 0.5 }), /frequency 0 Hz is not positive/);
    assert.throws(() => omega({ frequency: 1, damping: -0.1 }), /damping ratio -0.1 is negative/);
  });
});
