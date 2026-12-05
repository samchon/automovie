import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineEnvelope as Envelope } from "../index";

describe("AutoMovieEngineEnvelope", () => {
  test("interpolates and extrapolates ordinary values and returns the exact end", () => {
    const line = Envelope.prepareLerp(2, 6);
    assert.deepEqual([0, 0.25, 1.5].map(line), [2, 3, 8]);
    assert.equal(Envelope.prepareLerp(-1e16, 1)(1), 1);
  });

  test("clamps smooth ramps and preserves their distinct quarter values", () => {
    for (const [read, quarter] of [
      [Envelope.prepareSmooth(), 5 / 32],
      [Envelope.prepareSmoother(), 53 / 512],
      [Envelope.prepareOut(), 37 / 64],
    ] as const)
      assert.deepEqual([-1, 0.25, 2].map(read), [0, quarter, 1]);
  });

  test("equals the clamped cubic and quintic at the unit ends, their neighbours and both infinities", () => {
    const smooth = Envelope.prepareSmooth();
    const smoother = Envelope.prepareSmoother();
    for (const x of [-Infinity, -1, -Number.EPSILON, -0, 0, Number.EPSILON, 0.25, 0.5, 1 - Number.EPSILON, 1, 1 + Number.EPSILON, Infinity]) {
      const t: number = Math.min(1, Math.max(0, x));
      assert.equal(smooth(x), t * t * (3 - 2 * t), `cubic at ${x}`);
      assert.equal(smoother(x), t * t * t * (t * (6 * t - 15) + 10), `quintic at ${x}`);
    }
  });

  test("clamps nonfinite extrapolation and approaches the two endpoints smoothly", () => {
    for (const read of [Envelope.prepareSmooth(), Envelope.prepareSmoother()]) {
      assert.equal(read(-Infinity), 0);
      assert.equal(read(-Number.EPSILON), 0);
      assert.equal(read(0), 0);
      assert.ok(read(Number.EPSILON) > 0);
      assert.ok(Math.abs(read(1 - Number.EPSILON) - 1) <= 8 * Number.EPSILON);
      assert.equal(read(1 + Number.EPSILON), 1);
      assert.equal(read(Infinity), 1);
    }
  });

  test("reads ramps, holds and pulses at their authored seconds", () => {
    assert.deepEqual([1, 2, 3, 4].map(Envelope.prepareRamp(2, 4)), [0, 0, 0.5, 1]);
    assert.deepEqual([1.99, 2].map(Envelope.prepareRamp(2, 2)), [0, 1]);
    assert.deepEqual([2, 3, 4, 5, 6, 7].map(Envelope.preparePlateau(2, 4, 5, 7)), [0, 0.5, 1, 1, 0.5, 0]);
    assert.deepEqual([2, 4].map(Envelope.preparePlateau(2, 2, 4, 4)), [1, 0]);
    assert.deepEqual([2.5, 4, 5.5, 6].map(Envelope.preparePulse(2, 4, 6)), [5 / 32, 1, 5 / 32, 0]);
  });

  test("uses the short angular arc and holds the sign of exact half-turns", () => {
    const arc = Envelope.prepareAngle(3 * Math.PI / 4, -3 * Math.PI / 4);
    assert.ok(Math.abs(arc(0.5) - Math.PI) <= 1e-15);
    assert.ok(Math.abs(arc(1) - 5 * Math.PI / 4) <= 1e-15);
    assert.equal(Envelope.prepareAngle(0, Math.PI)(0.5), Math.PI / 2);
    assert.equal(Envelope.prepareAngle(0, -Math.PI)(0.5), -Math.PI / 2);
  });
});
