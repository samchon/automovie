import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePlaybackSlot } from "./preparePlaybackSlot";

describe("preparePlaybackSlot", () => {
  test("reads the slot whose seam opens at or before a second", () => {
    const slot = preparePlaybackSlot(1, 2, (index) => 1 + 2 * index);
    for (const [t, index] of [
      [1, 0],
      [2.75, 0],
      [3, 1],
      [0.75, -1],
      [-1, -1],
      [-1.25, -2],
    ] as const)
      assert.equal(slot(t), index, `at ${t}`);
  });

  test("defers to the seams where they round off the even grid", () => {
    // Seam 1 lies late at 3.5 and seam 3 early at 6.5.
    const seam = (index: number): number =>
      index === 1 ? 3.5 : index === 3 ? 6.5 : 1 + 2 * index;
    const slot = preparePlaybackSlot(1, 2, seam);
    assert.equal(slot(3.25), 0);
    assert.equal(slot(3.5), 1);
    assert.equal(slot(6.75), 3);
  });
});
