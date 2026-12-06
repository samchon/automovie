import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IOrbitAscentFlight } from "./IOrbitAscentFlight";
import { orbitAscentVerticalMinimum } from "./orbitAscentVerticalMinimum";

// Vertical motion with up(t) = -2 + 2t and height(t) = 10 - 2t + t^2, lowest at t = 1.
const read = (t: number): IOrbitAscentFlight => ({ distance: 0, ahead: 0, up: -2 + 2 * t, height: 10 - 2 * t + t * t });

describe("orbitAscentVerticalMinimum", (): void => {
  test("finds the height at the turning point of a descent that climbs again", (): void => {
    // The root is resolved to 0.001 m / 2 m/s in time, so height is within (5e-4)^2 of 9.
    assert.ok(Math.abs(orbitAscentVerticalMinimum(read, read(0), read(2), 2) - 9) < 1e-6);
  });

  test("takes the lower endpoint when the vertical speed never turns upward", (): void => {
    assert.equal(orbitAscentVerticalMinimum(read, read(1), read(2), 1), 9);
    assert.equal(orbitAscentVerticalMinimum(read, read(0), read(0.5), 0.5), 9.25);
  });

  test("has no bound for an overflowed vertical speed", (): void => {
    assert.equal(orbitAscentVerticalMinimum(read, read(0), { ...read(2), up: Infinity }, 2), Infinity);
    assert.equal(orbitAscentVerticalMinimum(read, read(0), { ...read(2), up: -Infinity }, 2), Infinity);
  });
});
