import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareWaveClock } from "./prepareWaveClock";

describe("prepareWaveClock", () => {
  test("reads the spatial phase of a distance within one wavelength", () => {
    const clock = prepareWaveClock(2, 0.5, 0, 1);
    assert.equal(clock.speed, 1);
    assert.ok(nclose(clock.omega, Math.PI, 1e-15));
    assert.ok(nclose(clock.spatial(0.5), Math.PI / 2, 1e-15));
    assert.ok(nclose(clock.spatial(2.5), Math.PI / 2, 1e-15));
  });

  test("reads the temporal phase from the initial share within one period", () => {
    // Period 4 s, initial share 0.25 of a turn.
    const clock = prepareWaveClock(1, 0.25, 1.25, 0.25);
    assert.ok(nclose(clock.temporal(0), Math.PI / 2, 1e-15));
    assert.ok(nclose(clock.temporal(1), Math.PI, 1e-15));
    assert.ok(nclose(clock.temporal(5), Math.PI, 1e-15));
  });

  test("reads a negative frequency's period by its magnitude", () => {
    const clock = prepareWaveClock(1, -0.5, 0, -0.5);
    assert.ok(nclose(clock.temporal(0.5), -Math.PI / 2, 1e-15));
    assert.ok(nclose(clock.temporal(2.5), -Math.PI / 2, 1e-15));
  });
});
