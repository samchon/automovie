import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IRoomToneBand } from "./IRoomToneBand";
import { roomToneBankResponse } from "./roomToneBankResponse";

const RATE: number = 48_000;

/** The cookbook constant-0-dB-peak band-pass at `hz` with Q = √2. */
function band(hz: number, gain: number): IRoomToneBand {
  const omega: number = (2 * Math.PI * hz) / RATE;
  const alpha: number = Math.sin(omega) / (2 * Math.SQRT2);
  const a0: number = 1 + alpha;
  return { gain, b0: alpha / a0, a1: (-2 * Math.cos(omega)) / a0, a2: (1 - alpha) / a0 };
}

describe("roomToneBankResponse", (): void => {
  test("a 0 dB band passes its centre at its gain", (): void => {
    const [re, im] = roomToneBankResponse([band(1000, 0.5)], (2 * Math.PI * 1000) / RATE);
    assert.ok(Math.abs(re - 0.5) < 1e-12 && Math.abs(im) < 1e-12);
  });

  test("the band-pass zeros stop DC and Nyquist", (): void => {
    for (const omega of [0, Math.PI]) {
      const [re, im] = roomToneBankResponse([band(1000, 1)], omega);
      assert.ok(Math.abs(re) < 1e-15 && Math.abs(im) < 1e-15, `ω ${omega}`);
    }
  });

  test("sums its bands linearly", (): void => {
    const omega: number = 0.3;
    const [r1, i1] = roomToneBankResponse([band(500, 1)], omega);
    const [r2, i2] = roomToneBankResponse([band(2000, 3)], omega);
    const [re, im] = roomToneBankResponse([band(500, 1), band(2000, 3)], omega);
    assert.ok(Math.abs(re - (r1 + r2)) < 1e-15 && Math.abs(im - (i1 + i2)) < 1e-15);
  });
});
