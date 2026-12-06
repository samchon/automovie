import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCubicHermiteValue } from "./prepareCubicHermiteValue";

describe("prepareCubicHermiteValue", () => {
  test("reads s^3 between keys two seconds apart", () => {
    const read: (u: number) => number = prepareCubicHermiteValue(0, 0, 8, 12, 2);
    assert.equal(read(0), 0);
    assert.equal(read(0.5), 1);
    assert.equal(read(1), 8);
  });

  test("reads a line from matching per-second tangents", () => {
    // The line 1 + 2s over one second.
    const read: (u: number) => number = prepareCubicHermiteValue(1, 2, 3, 2, 1);
    assert.equal(read(0.25), 1.5);
    assert.equal(read(0.75), 2.5);
  });
});
