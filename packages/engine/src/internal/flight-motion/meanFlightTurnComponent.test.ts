import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { meanFlightTurnComponent } from "./meanFlightTurnComponent";

describe("meanFlightTurnComponent", (): void => {
  test("is the mean of cos or sin over a turn of the given change", (): void => {
    // (1/c) ∫ cos(a + s) ds over [0, c] = (sin(a + c) - sin a) / c, and likewise for sin.
    const a: number = 0.3;
    const c: number = 1.1;
    assert.ok(Math.abs(meanFlightTurnComponent(a, c, true) - (Math.sin(a + c) - Math.sin(a)) / c) <= 1e-15);
    assert.ok(Math.abs(meanFlightTurnComponent(a, c, false) - (Math.cos(a) - Math.cos(a + c)) / c) <= 1e-15);
  });

  test("reduces to the plain cosine or sine for a straight leg", (): void => {
    assert.equal(meanFlightTurnComponent(0.7, 0, true), Math.cos(0.7));
    assert.equal(meanFlightTurnComponent(0.7, 0, false), Math.sin(0.7));
  });

  test("averages to zero over a full circle", (): void => {
    assert.ok(Math.abs(meanFlightTurnComponent(0.4, 2 * Math.PI, true)) <= 1e-16);
  });
});
