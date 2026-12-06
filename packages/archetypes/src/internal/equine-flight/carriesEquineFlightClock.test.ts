import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { carriesEquineFlightClock } from "./carriesEquineFlightClock";

describe("carriesEquineFlightClock", (): void => {
  const flight = { phase: 0.5 };

  test("carries a swing that lifts by the held phase and lands after it", (): void => {
    assert.equal(carriesEquineFlightClock(flight, 0.25, 0.75), true);
    assert.equal(carriesEquineFlightClock(flight, 0.5, 0.75), true);
  });

  test("leaves a swing that lifts after the hold or lands by it", (): void => {
    assert.equal(carriesEquineFlightClock(flight, 0.6, 0.75), false);
    assert.equal(carriesEquineFlightClock(flight, 0.25, 0.5), false);
    assert.equal(carriesEquineFlightClock(flight, 0.1, 0.4), false);
  });

  test("carries nothing without a flight", (): void => {
    assert.equal(carriesEquineFlightClock(undefined, 0, 1), false);
  });
});
