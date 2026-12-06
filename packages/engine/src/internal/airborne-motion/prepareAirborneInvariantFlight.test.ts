import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAirborneInvariantFlight } from "./prepareAirborneInvariantFlight";

describe("prepareAirborneInvariantFlight", (): void => {
  test("copies inputs at preparation, holds outside [start, end], and integrates constant body rate and tangents", (): void => {
    const initial = { x: 0, y: 0, z: 0, w: 1 };
    const rate = { x: 0, y: Math.PI, z: 0 };
    const dir = { x: 2, y: -1, z: 0.5 };
    const flight = prepareAirborneInvariantFlight(1, 3, 0.05, initial, rate, [dir]);

    // Mutating caller inputs must not affect the prepared flight.
    initial.w = 0;
    rate.y = 0;
    dir.x = 99;

    assert.equal(flight.start, 1);
    assert.equal(flight.end, 3);
    assert.equal(flight.h, 0.05);
    assert.equal(flight.knots, 2);

    // Clamped before start (t = 0 -> span = 0): identity orientation and zero variation.
    const before = flight.orientation(0);
    assert.deepEqual(before, { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(flight.variations(0), [{ x: 0, y: 0, z: 0 }]);

    // At t = 1.5 (span = 0.5 s): turn by pi/2 rad about +Y -> q = (0, sqrt(1/2), 0, sqrt(1/2)).
    const mid = flight.orientation(1.5);
    assert.ok(Math.abs(mid.y - Math.SQRT1_2) <= 1e-15 && Math.abs(mid.w - Math.SQRT1_2) <= 1e-15);
    assert.deepEqual(flight.variations(1.5), [{ x: 1, y: -0.5, z: 0.25 }]);

    // Clamped after end (t = 5 -> span = 2 s).
    assert.deepEqual(flight.variations(5), [{ x: 4, y: -2, z: 1 }]);
  });
});
