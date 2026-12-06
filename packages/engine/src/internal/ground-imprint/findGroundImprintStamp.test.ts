import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IGroundImprintBounds } from "./IGroundImprintBounds";
import type { IGroundImprintStamp } from "./IGroundImprintStamp";
import type { IGroundImprintStampTree } from "./IGroundImprintStampTree";
import { findGroundImprintStamp } from "./findGroundImprintStamp";

function box(left: number, right: number): IGroundImprintBounds {
  return { left, right, near: 0, far: 1 };
}

describe("findGroundImprintStamp", () => {
  // Press 0 is an L of two parts over [0, 2]; press 1 covers [1, 3] whole.
  const stamps: IGroundImprintStamp[] = [
    { bounds: box(0, 2), time: 0, parts: [box(0, 0.5), box(1.5, 2)], read: () => 0 },
    { bounds: box(1, 3), time: 1, read: () => 0 },
  ];
  const tree: IGroundImprintStampTree = {
    bounds: box(0, 3),
    first: 0,
    children: [{ bounds: box(0, 2), first: 0 }, { bounds: box(1, 3), first: 1 }],
  };

  test("returns the earliest started press whose parts cover the point", () => {
    assert.equal(findGroundImprintStamp(tree, stamps, 1.75, 0.5, 2), 0);
    // Inside press 0's box but between its parts, press 1 holds the point.
    assert.equal(findGroundImprintStamp(tree, stamps, 1.25, 0.5, 2), 1);
    // Edges belong to the box.
    assert.equal(findGroundImprintStamp(tree, stamps, 3, 1, 2), 1);
  });

  test("returns the bound when no started press covers the point", () => {
    assert.equal(findGroundImprintStamp(tree, stamps, 1.25, 0.5, 1), 1);
    assert.equal(findGroundImprintStamp(tree, stamps, 0.75, 0.5, 2), 2);
    assert.equal(findGroundImprintStamp(tree, stamps, 1, 2, 2), 2);
  });

  test("never reads the parts of a press its box or index bound prunes", () => {
    let reads: number = 0;
    const counted: IGroundImprintStamp[] = stamps.map((stamp: IGroundImprintStamp): IGroundImprintStamp => ({
      ...stamp,
      get parts(): readonly IGroundImprintBounds[] | undefined {
        ++reads;
        return stamp.parts;
      },
    }));
    findGroundImprintStamp(tree, counted, 2.5, 0.5, 2);
    findGroundImprintStamp(tree, counted, 0.25, 0.5, 0);
    assert.equal(reads, 1);
  });
});
