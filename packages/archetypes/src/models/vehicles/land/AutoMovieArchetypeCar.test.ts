import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeCar } from "./AutoMovieArchetypeCar";

describe("AutoMovieArchetypeCar seat geometry", (): void => {
  test("places the seating reference aft of the ball of foot and lets the pedal plane fall as the seat rises", (): void => {
    const low = AutoMovieArchetypeCar.seatAft(0.55);
    const high = AutoMovieArchetypeCar.seatAft(0.75);
    assert.ok(Number.isFinite(low) && Number.isFinite(high));
    assert.ok(low > 0 && high > 0);
    assert.ok(low > high, `seatAft falls with height: ${low} vs ${high}`);
    const lowAngle = AutoMovieArchetypeCar.pedalPlane(0.55);
    const highAngle = AutoMovieArchetypeCar.pedalPlane(0.75);
    assert.ok(Number.isFinite(lowAngle) && Number.isFinite(highAngle));
    assert.ok(lowAngle > highAngle);
    assert.throws(() => AutoMovieArchetypeCar.seatAft(Number.NaN));
    assert.throws(() => AutoMovieArchetypeCar.pedalPlane(Number.POSITIVE_INFINITY));
  });
});
