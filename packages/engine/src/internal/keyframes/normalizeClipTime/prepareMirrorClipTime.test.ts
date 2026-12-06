import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMirrorClipTime } from "./prepareMirrorClipTime";

describe("prepareMirrorClipTime", () => {
  test("folds a mirror loop and reports the direction just before the instant", () => {
    const read = prepareMirrorClipTime(4);
    // Forward over [0, 4), backward over [4, 8): the seam at 4 is reached
    // going forward and the seam at 8 going backward.
    for (const [t, time, reversedFromLeft] of [
      [1, 1, false],
      [4, 4, false],
      [5, 3, true],
      [8, 0, true],
      [9, 1, false],
    ] as const)
      assert.deepEqual(read(t), { time, reversedFromLeft }, `at ${t}`);
  });

  test("holds a clip of no length unreversed", () => {
    assert.deepEqual(prepareMirrorClipTime(0)(2), { time: 0, reversedFromLeft: false });
  });
});
