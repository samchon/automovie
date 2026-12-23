import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRoomToneBand } from "./IRoomToneBand";
import { fitRoomToneGains } from "./fitRoomToneGains";

/** A one-octave band-pass at `hz` for 48 kHz. */
function band(hz: number): Omit<IRoomToneBand, "gain"> {
  const omega: number = (2 * Math.PI * hz) / 48_000;
  const alpha: number = Math.sin(omega) / (2 * Math.SQRT2);
  return { b0: alpha / (1 + alpha), a1: (-2 * Math.cos(omega)) / (1 + alpha), a2: (1 - alpha) / (1 + alpha) };
}

describe("fitRoomToneGains", (): void => {
  test("one octave has no shape to fit", (): void => {
    assert.deepEqual(fitRoomToneGains({ slope: [], bands: [band(1000)], bandsHz: [1000], tilt: -6, rate: 48_000 }), { gains: [1], error: 0 });
  });

  test("ends inside the tolerance where the bands can hold the tilt", (): void => {
    const bandsHz: number[] = [500, 1000, 2000];
    const { gains, error } = fitRoomToneGains({ slope: [], bands: bandsHz.map(band), bandsHz, tilt: 0, rate: 48_000 });
    assert.ok(error <= 0.05, `${error} dB`);
    // White noise rises by 3.01 dB per octave, so level octaves need falling gains.
    assert.ok(gains[0]! > gains[1]! && gains[1]! > gains[2]!);
  });

  test("ends with its error where the skirts of the bands cover the tilt", (): void => {
    const bandsHz: number[] = [250, 500, 1000, 2000, 4000];
    const { gains, error } = fitRoomToneGains({ slope: [], bands: bandsHz.map(band), bandsHz, tilt: -40, rate: 48_000 });
    assert.ok(error > 1 && Number.isFinite(error), `${error} dB`);
    assert.ok(gains.every(Number.isFinite));
  });
});
