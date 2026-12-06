import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAnchoredPeristalticWave } from "./prepareAnchoredPeristalticWave";

describe("prepareAnchoredPeristalticWave", (): void => {
  test("advances by strain * wavelength * (1 - duty) / 2 per period and keeps anchored points stationary", (): void => {
    // wavelength = 2 m, frequency = 2 Hz (period = 0.5 s, speed = 4 m/s), strain = 0.5, duty = 0.5.
    // moving = 0.5, mean = 0.25 -> advance per period = +1 * (0.5 * 2 * 0.25) = 0.25 m, drift = 0.5 m/s.
    const prepared = prepareAnchoredPeristalticWave(
      {
        type: "peristaltic",
        links: [2, 1],
        wavelength: 2,
        frequency: 2,
        strain: 0.5,
        duty: 0.5,
        phase: 0,
      },
      [0, 2, 3],
      4,
    );
    assert.equal(prepared.success, true);
    if (!prepared.success) return;

    assert.equal(prepared.value.speed, 4);
    assert.ok(Math.abs(prepared.value.advance - 0.25) <= 1e-15);

    // At t = 0, head starts at origin; after one full period (t = 0.5 s), head advances by 0.25 m.
    const startFrames = prepared.value.at(0);
    const periodFrames = prepared.value.at(0.5);
    assert.ok(Math.abs(startFrames[0]!.position.z) <= 1e-15);
    assert.ok(Math.abs(periodFrames[0]!.position.z - 0.25) <= 1e-12);

    // Link 0 spans one full wavelength (partialLength = 0 -> partialShare = 0), so its stretch is constant:
    // minimum + strain * mean = 0.5 + 0.5 * 0.25 = 0.625 at every instant!
    assert.ok(Math.abs(prepared.value.stretch(0)[0]! - 0.625) <= 1e-15);
    assert.ok(Math.abs(prepared.value.stretch(0.125)[0]! - 0.625) <= 1e-15);

    // At t = 0.25 s (half period), phase = 0.25 + 0.5 = 0.75 >= moving (0.5), so link 0's leading point is anchored (rate.z = 0).
    assert.equal(prepared.value.rate(0.25)[0]!.z, 0);
  });

  test("reverses advance sign for negative frequency and refuses full-collapse strain", (): void => {
    const backward = prepareAnchoredPeristalticWave(
      {
        type: "peristaltic",
        links: [1],
        wavelength: 2,
        frequency: -1,
        strain: 0.4,
        duty: 0.5,
      },
      [0, 1],
      -2,
    );
    assert.equal(backward.success, true);
    if (backward.success) {
      assert.ok(Math.abs(backward.value.advance + 0.2) <= 1e-15);
    }

    const collapsed = prepareAnchoredPeristalticWave(
      {
        type: "peristaltic",
        links: [1],
        wavelength: 2,
        frequency: 1,
        strain: 1,
        duty: 0.5,
      },
      [1, 2],
      2,
    );
    assert.equal(collapsed.success, false);
  });
});
