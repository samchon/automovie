import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { limitTruePeak } from "./limitTruePeak";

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
