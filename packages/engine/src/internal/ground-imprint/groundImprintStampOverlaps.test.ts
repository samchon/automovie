import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IGroundImprintStamp } from "./IGroundImprintStamp";
import { groundImprintStampOverlaps } from "./groundImprintStampOverlaps";

const box = (left: number, right: number, near: number, far: number) => ({ left, right, near, far });
const read = (): number => 0;

describe("groundImprintStampOverlaps", () => {
  test("compares extents for rectangles", () => {
    const stamp: IGroundImprintStamp = { bounds: box(0, 2, 0, 2), time: 0, read };
    assert.equal(groundImprintStampOverlaps(stamp, box(1, 3, 1, 3), undefined), true);
    assert.equal(groundImprintStampOverlaps(stamp, box(3, 4, 0, 2), undefined), false);
  });

  test("compares decomposed parts when an outline is concave", () => {
    // An L of two parts whose notch [1, 2] x [1, 2] is empty.
    const stamp: IGroundImprintStamp = {
      bounds: box(0, 2, 0, 2),
      time: 0,
      parts: [box(0, 1, 0, 2), box(1, 2, 0, 1)],
      read,
    };
    assert.equal(groundImprintStampOverlaps(stamp, box(1.25, 1.75, 1.25, 1.75), undefined), false);
    assert.equal(groundImprintStampOverlaps(stamp, box(0.5, 1.5, 1.25, 1.75), undefined), true);
  });
});
