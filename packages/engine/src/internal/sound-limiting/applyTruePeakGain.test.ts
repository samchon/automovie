import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applyTruePeakGain } from "./applyTruePeakGain";

function apply(required: number[], lookAhead: number, release: number) {
  const pcm: Float32Array = new Float32Array(required.length * 2).fill(1);
  const smallest: number = applyTruePeakGain(
    pcm,
    Float32Array.from(required),
    new Float32Array(required.length + lookAhead),
    lookAhead,
    release,
  );
  return { smallest, left: [...pcm.filter((_, i: number): boolean => i % 2 === 0)], pcm };
}

describe("applyTruePeakGain", (): void => {
  test("without look-ahead and with instant release the gain is the requirement", (): void => {
    const { smallest, left } = apply([1, 0.5, 1], 0, 1);
    assert.equal(smallest, 0.5);
    assert.deepEqual(left, [1, 0.5, 1]);
  });

  test("the attack is a straight ramp of held minima that reaches the peak's gain at the peak", (): void => {
    // Held minima over 3 frames: 1 1 1 ½ ½ ½ 1 1 for virtual frames −2 … 5;
    // each frame's gain is the mean of its own and the two before.
    const { smallest, left } = apply([1, 1, 1, 0.5, 1, 1], 2, 1);
    assert.equal(smallest, 0.5);
    assert.deepEqual(
      left,
      [1, 2.5 / 3, 2 / 3, 0.5, 2 / 3, 2.5 / 3].map((gain: number): number => Math.fround(gain)),
    );
  });

  test("a slow release recovers toward one by its factor per frame", (): void => {
    const { left } = apply([0.5, 1, 1], 0, 0.5);
    // Released: ½, then ½ + ½·½ = ¾, then ¾ + ¼·½ = ⅞.
    assert.deepEqual(left, [0.5, 0.75, 0.875]);
  });

  test("both channels get the same gain and unity frames are untouched", (): void => {
    const { pcm } = apply([1, 0.25], 0, 1);
    assert.deepEqual([...pcm], [1, 1, 0.25, 0.25]);
  });
});
