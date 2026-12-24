import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { roomToneBandResponse } from "./roomToneBandResponse";

const RATE: number = 48_000;
const OMEGA: number = (2 * Math.PI * 1000) / RATE;
const ALPHA: number = Math.sin(OMEGA) / (2 * Math.SQRT2);

/** The cookbook constant-0-dB-peak band-pass at 1 kHz with Q = √2. */
const BAND: { b0: number; a1: number; a2: number } = {
  b0: ALPHA / (1 + ALPHA),
  a1: (-2 * Math.cos(OMEGA)) / (1 + ALPHA),
  a2: (1 - ALPHA) / (1 + ALPHA),
};

describe("roomToneBandResponse", (): void => {
  test("a 0 dB band passes its centre unchanged", (): void => {
    const [re, im]: readonly [number, number] = roomToneBandResponse(BAND, OMEGA);
    assert.ok(Math.abs(re - 1) < 1e-12 && Math.abs(im) < 1e-12);
  });

  test("the band-pass zeros stop DC and half the rate", (): void => {
    for (const omega of [0, Math.PI]) {
      const [re, im]: readonly [number, number] = roomToneBandResponse(BAND, omega);
      assert.ok(Math.abs(re) < 1e-15 && Math.abs(im) < 1e-15, `ω ${omega}`);
    }
  });
});
