import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { measureIntegratedLoudness } from "./measureIntegratedLoudness";

function stereoSine(dbfs: number, seconds: number, hz: number = 1000): Float32Array {
  const amplitude: number = 10 ** (dbfs / 20);
  const pcm: Float32Array = new Float32Array(48_000 * seconds * 2);
  for (let n: number = 0; n < 48_000 * seconds; ++n)
    pcm[2 * n] = pcm[2 * n + 1] = amplitude * Math.sin((2 * Math.PI * hz * n) / 48_000);
  return pcm;
}

// EBU Tech 3341 (2016) Table 1, cases 1 and 2: a stereo 1 kHz sine at -23 and
// -33 dBFS reads -23.0 and -33.0 LUFS within 0.1 LU.
describe("measureIntegratedLoudness", (): void => {
  test("meets EBU Tech 3341 cases 1 and 2", (): void => {
    assert.ok(Math.abs(measureIntegratedLoudness(stereoSine(-23, 20), 48_000)! + 23) < 0.1);
    assert.ok(Math.abs(measureIntegratedLoudness(stereoSine(-33, 20), 48_000)! + 33) < 0.1);
  });

  test("returns null for silence and for a level below the absolute gate", (): void => {
    assert.equal(measureIntegratedLoudness(new Float32Array(48_000 * 2), 48_000), null);
    assert.equal(measureIntegratedLoudness(stereoSine(-80, 2), 48_000), null);
  });
});
