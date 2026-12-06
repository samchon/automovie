import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { flightProjectileDragFlightTime } from "./flightProjectileDragFlightTime";

describe("flightProjectileDragFlightTime", () => {
  test("keeps a positive bounded time", () => {
    assert.equal(flightProjectileDragFlightTime(1.25), 1.25);
  });

  test("clamps a time before the release to zero", () => {
    assert.equal(flightProjectileDragFlightTime(-0.5), 0);
  });

  test("refuses an unbounded flight", () => {
    assert.throws(() => flightProjectileDragFlightTime(Infinity), RangeError);
  });
});
