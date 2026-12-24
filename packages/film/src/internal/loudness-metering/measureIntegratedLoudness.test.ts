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

  test("counts a loudspeaker beside the listener 1.41 times and the low-frequency channel not at all", (): void => {
    const [front, side, low] = [
      { label: "M+030", azimuthDegrees: 30 },
      { label: "M-110", azimuthDegrees: -110 },
      { label: "LFE1", azimuthDegrees: 90, lowFrequencyEffects: true },
    ] as const;
    const pcm: Float32Array = stereoSine(-23, 3);
    const alone: number = measureIntegratedLoudness(pcm, 48_000, [front, low])!;
    assert.ok(Math.abs(measureIntegratedLoudness(pcm, 48_000, [front, side])! - alone - 10 * Math.log10(2.41)) < 1e-9);
    assert.ok(Math.abs(measureIntegratedLoudness(pcm, 48_000, [front, { ...side, elevationDegrees: 45 }])! - alone - 10 * Math.log10(2)) < 1e-9);
    assert.equal(measureIntegratedLoudness(pcm, 48_000, [low, { ...low, label: "LFE2" }]), null);
    // Three channels of the same tone hold three times the energy of one.
    const three: Float32Array = Float32Array.from({ length: 48_000 * 9 }, (_, n): number => pcm[2 * Math.floor(n / 3)]!);
    assert.ok(Math.abs(measureIntegratedLoudness(three, 48_000, 3)! - alone - 10 * Math.log10(3)) < 1e-9);
  });

  test("returns null for silence and for a level below the absolute gate", (): void => {
    assert.equal(measureIntegratedLoudness(new Float32Array(48_000 * 2), 48_000), null);
    assert.equal(measureIntegratedLoudness(stereoSine(-80, 2), 48_000), null);
  });
});
