import assert from "node:assert/strict";
import { test } from "vitest";
import { limitTruePeak } from "./limitTruePeak";
import { prepareTruePeaks } from "./prepareTruePeaks";

test("uses one look-ahead ring across repeated gain trials and bypasses quiet input", () => {
  const uses: number[] = [];
  for (const frames of [8, 16]) {
    const held = new Float32Array(4).fill(-1);
    const scratch = { held, required: new Float32Array(frames) };
    const settings = {
      sampleRate: 48000, ceilingDbtp: -6, lookAheadSeconds: 3 / 48000, releaseSeconds: 0.001,
    };
    const quiet = new Float32Array(2 * frames);
    assert.equal(limitTruePeak({ ...settings, scratch, pcm: quiet }).gainDb, 0);
    assert.ok(held.every((value) => value === -1));
    for (const level of [1, 2]) {
      const pcm = new Float32Array(2 * frames);
      pcm[0] = level;
      pcm[pcm.length - 1] = -level;
      const direct = pcm.slice();
      const result = limitTruePeak({ ...settings, scratch, pcm });
      assert.deepEqual(result, limitTruePeak({ ...settings, pcm: direct }));
      assert.deepEqual(pcm, direct);
      assert.ok(result.gainDb < 0);
      uses.push(held.filter((value) => value !== -1).length);
    }
  }
  assert.deepEqual(uses, [4, 4, 4, 4]);
});

test("limits a stereo impulse in place without changing its channel balance", () => {
  const pcm = Float32Array.of(1, -1);
  const measured = limitTruePeak({
    pcm,
    sampleRate: 48_000,
    ceilingDbtp: 20 * Math.log10(0.5),
    lookAheadSeconds: 0,
    releaseSeconds: 0.001,
  });
  assert.ok(measured.peak <= 0.5);
  assert.ok(measured.gainDb < -6);
  assert.ok(pcm[0]! > 0 && pcm[0]! <= 0.5);
  assert.equal(pcm[0], -pcm[1]!);
});

test("one loud channel of five lowers all of them alike", () => {
  const pcm = Float32Array.of(0.1, 0.2, 1, -0.4, 0);
  const measured = limitTruePeak({
    pcm, channels: 5, sampleRate: 48_000, ceilingDbtp: 20 * Math.log10(0.5), lookAheadSeconds: 0, releaseSeconds: 0.001,
  });
  assert.ok(measured.peak <= 0.5 && pcm[2]! > 0.2);
  for (const [n, dry] of [0.1, 0.2, 1, -0.4, 0].entries()) assert.ok(Math.abs(pcm[n]! - dry * pcm[2]!) < 1e-7);
});

test("the peaks of the mix limit its multiple as a measurement of the multiple does", () => {
  const mix = Float32Array.from({ length: 4_800 }, (_, n): number => (n > 2_000 && n < 2_400 ? 0.9 : 0.05) * Math.sin(n * 0.7));
  // A power of two scales every sample exactly.
  const [alone, told] = [0, 1].map((): Float32Array => mix.map((sample): number => sample * 4));
  const props = { sampleRate: 48_000, ceilingDbtp: -2, lookAheadSeconds: 0.005, releaseSeconds: 0.1 };
  const peaks = prepareTruePeaks(mix, 2);
  assert.deepEqual(
    limitTruePeak({ ...props, pcm: told!, mix: { peaks, gain: 4 } }),
    limitTruePeak({ ...props, pcm: alone! }),
  );
  assert.deepEqual(told, alone);
  assert.notDeepEqual(told, mix.map((sample): number => sample * 4));
});

test("refuses an incomplete stereo frame before touching its samples", () => {
  const pcm = Float32Array.of(1, -1, 0.25);
  assert.throws(
    () =>
      limitTruePeak({
        pcm,
        sampleRate: 48_000,
        ceilingDbtp: -2,
        lookAheadSeconds: 0,
        releaseSeconds: 0.001,
      }),
    /whole stereo frames/,
  );
  assert.deepEqual(pcm, Float32Array.of(1, -1, 0.25));
});

test("holds every ceiling, also where a limited wave leaves peaks between its samples", () => {
  for (const [ceilingDbtp, lookAheadSeconds, releaseSeconds] of [
    [-2, 0.005, 0.1], [-2, 0, 0.00001], [-20, 0.0001, 0.00001], [-60, 0, 0.001],
  ] as const) {
    let seed = 1;
    const pcm = Float32Array.from({ length: 9_600 }, (): number => {
      seed = seed * 48_271 % 2_147_483_647;
      return 8 * (seed / 2_147_483_647 - 0.5);
    });
    const measured = limitTruePeak({ pcm, sampleRate: 48_000, ceilingDbtp, lookAheadSeconds, releaseSeconds });
    const ceiling = 10 ** (ceilingDbtp / 20);
    assert.ok(measured.peak <= ceiling && measured.peak > ceiling / 2);
    assert.ok(pcm.every((sample) => Math.abs(sample) <= ceiling));
  }
});
