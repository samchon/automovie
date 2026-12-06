import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { midpointGjkInterval } from "./midpointGjkInterval";

describe("midpointGjkInterval", () => {
  it("returns a point interval's value exactly, infinities included", () => {
    assert.equal(midpointGjkInterval([0.1, 0.1]), 0.1);
    assert.equal(midpointGjkInterval([Infinity, Infinity]), Infinity);
  });

  it("halves before adding, so the widest finite interval does not overflow", () => {
    assert.equal(midpointGjkInterval([1, 3]), 2);
    assert.equal(midpointGjkInterval([-Number.MAX_VALUE, Number.MAX_VALUE]), 0);
    assert.equal(midpointGjkInterval([Number.MAX_VALUE / 2, Number.MAX_VALUE]), Number.MAX_VALUE * 0.75);
  });
});
