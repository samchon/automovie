import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IGroundImprintStamp } from "./IGroundImprintStamp";
import { findGroundImprintStamp } from "./findGroundImprintStamp";
import { prepareGroundImprintIndex } from "./prepareGroundImprintIndex";

const stamp = (left: number, right: number, time: number): IGroundImprintStamp => ({
  bounds: { left, right, near: 0, far: 1 },
  time,
  read: () => 0,
});

describe("prepareGroundImprintIndex", () => {
  const stamps: IGroundImprintStamp[] = [stamp(4, 5, 0), stamp(0, 1, 1), stamp(2, 3, 2), stamp(1, 2, 3)];
  const tree = prepareGroundImprintIndex(stamps);

  test("encloses every press and keeps the earliest index at the root", () => {
    assert.deepEqual(tree.bounds, { left: 0, right: 5, near: 0, far: 1 });
    assert.equal(tree.first, 0);
  });

  test("finds the earliest started press covering a point", () => {
    assert.equal(findGroundImprintStamp(tree, stamps, 4.5, 0.5, 4), 0);
    assert.equal(findGroundImprintStamp(tree, stamps, 0.5, 0.5, 4), 1);
    // x = 1 lies on presses 1 and 3; the earlier wins.
    assert.equal(findGroundImprintStamp(tree, stamps, 1, 0.5, 4), 1);
    assert.equal(findGroundImprintStamp(tree, stamps, 1.5, 0.5, 4), 3);
  });

  test("ignores presses that have not started and points outside", () => {
    assert.equal(findGroundImprintStamp(tree, stamps, 1.5, 0.5, 3), 3);
    assert.equal(findGroundImprintStamp(tree, stamps, 3.5, 0.5, 4), 4);
  });
});
