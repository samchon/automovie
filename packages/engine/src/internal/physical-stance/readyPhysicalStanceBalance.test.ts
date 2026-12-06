import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readyPhysicalStanceBalance } from "./readyPhysicalStanceBalance";

describe("readyPhysicalStanceBalance", () => {
  // The dwell is 1/60 s.
  test("waits a dwell outside the support after a finished landing", () => {
    assert.equal(readyPhysicalStanceBalance({ outside: 1, seconds: 1 + 1 / 60 }), true);
    assert.equal(readyPhysicalStanceBalance({ outside: 1, seconds: 1.01 }), false);
    assert.equal(readyPhysicalStanceBalance({ landing: 1, outside: 0, seconds: 1 }), true);
  });

  test("is not ready inside the support or mid-landing", () => {
    assert.equal(readyPhysicalStanceBalance({ outside: undefined, seconds: 5 }), false);
    assert.equal(readyPhysicalStanceBalance({ landing: 0.5, outside: 0, seconds: 5 }), false);
  });
});
