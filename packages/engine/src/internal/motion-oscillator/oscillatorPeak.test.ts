import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { oscillatorPeak } from "./oscillatorPeak";

describe("oscillatorPeak", () => {
  test("peaks a quarter period after an undamped unit release at 1/ω", () => {
    const peak = oscillatorPeak({ frequency: 1, damping: 0 });
    assert.equal(peak.time, 0.25);
    assert.ok(nclose(peak.reach, 1 / (2 * Math.PI), 1e-16));
  });

  test("reaches the displacement of the damped unit release at its turning time", () => {
    const w: number = 2 * Math.PI * 2;
    for (const zeta of [0.3, 1, 3]) {
      const { time, reach } = oscillatorPeak({ frequency: 2, damping: zeta });
      const x: number =
        zeta < 1
          ? (Math.exp(-zeta * w * time) * Math.sin(w * Math.sqrt(1 - zeta * zeta) * time)) / (w * Math.sqrt(1 - zeta * zeta))
          : zeta === 1
            ? time * Math.exp(-w * time)
            : (Math.exp(-zeta * w * time) * Math.sinh(w * Math.sqrt(zeta * zeta - 1) * time)) / (w * Math.sqrt(zeta * zeta - 1));
      assert.ok(nclose(reach, x, 1e-15), `${zeta}`);
    }
  });

  test("keeps the slow pole of a strongly damped release", () => {
    // Poles −r and −1/r at angular frequency 1: ζ = (r + 1/r)/2 cancels catastrophically in ζ − √(ζ² − 1).
    const r: number = 2 ** 28;
    const strong = { frequency: 1 / (2 * Math.PI), damping: (r + 1 / r) / 2 };
    const time: number = (2 * Math.log(r)) / (r - 1 / r);
    const peak = oscillatorPeak(strong);
    assert.ok(nclose(peak.time, time, 1e-20), `${peak.time}`);
    assert.ok(nclose(peak.reach, Math.exp(-time / r) / r, 1e-21), `${peak.reach}`);
  });

  test("refuses a non-positive frequency and a negative damping ratio", () => {
    assert.throws(() => oscillatorPeak({ frequency: 0, damping: 0.5 }), /frequency 0 Hz/);
    assert.throws(() => oscillatorPeak({ frequency: 2, damping: -0.1 }), /damping ratio -0.1/);
  });
});
