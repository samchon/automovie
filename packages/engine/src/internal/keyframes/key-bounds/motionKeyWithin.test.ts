import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/makeMotionKeyFraction";
import type { IMotionKeyHull } from "./IMotionKeyHull";
import { motionKeyWithin } from "./motionKeyWithin";

describe("motionKeyWithin", () => {
  // The quadratic Bernstein controls 0, 2, 0 peak at 1 when t = 1/2. One
  // split gives the halves 0, 1, 1 and 1, 1, 0.
  const arch: IMotionKeyHull = {
    range: { low: 0, high: 2 },
    controls: [0n, 2n, 0n].map((n) => makeMotionKeyFraction(n)),
  };

  test("accepts a hull range inside the bounds without splitting", () => {
    const held: IMotionKeyHull = { range: { low: 1, high: 1 }, controls: [] };
    assert.deepEqual(motionKeyWithin([1, 1], [held], { low: 0, high: 1 }), {
      within: true,
      segments: [true],
    });
  });

  test("certifies a hull from both halves of one exact split", () => {
    assert.deepEqual(motionKeyWithin([0, 0], [arch], { low: 0, high: 1.2 }), {
      within: true,
      segments: [true],
    });
    assert.deepEqual(motionKeyWithin([0, 0], [arch], { low: 0, high: 0.9 }), {
      within: false,
      segments: [false],
    });
    assert.deepEqual(motionKeyWithin([0, 0], [arch], { low: -Infinity, high: 1 }), {
      within: true,
      segments: [true],
    });
  });

  test("rejects a key value outside the bounds even when every hull passes", () => {
    const held: IMotionKeyHull = { range: { low: 0, high: 0 }, controls: [] };
    assert.deepEqual(motionKeyWithin([0, 5], [held], { low: 0, high: 1 }), {
      within: false,
      segments: [true],
    });
  });

  test("rejects every segment of an empty or infinite-only range", () => {
    for (const range of [
      { low: 2, high: 1 },
      { low: Infinity, high: Infinity },
      { low: -Infinity, high: -Infinity },
    ])
      assert.deepEqual(motionKeyWithin([0, 0, 0], [arch, arch], range), {
        within: false,
        segments: [false, false],
      });
  });
});
