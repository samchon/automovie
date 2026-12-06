import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";
import { readHullSegmentEnclosingParameter } from "./readHullSegmentEnclosingParameter";

describe("readHullSegmentEnclosingParameter", () => {
  const at = (x: number, y: number, z: number, end: number): IHullSegmentVertex => ({ w: { x, y, z }, vertex: 0, end, slot: 0 });

  test("mixes the segment ends by the origin's sub-volumes", () => {
    // Total 64; the sub-volume opposite q is (1, 1, 1) · (16, 0, 0) = 16.
    assert.equal(
      readHullSegmentEnclosingParameter([at(-1, -1, -1, 0), at(3, -1, -1, 1), at(-1, 3, -1, 0), at(-1, -1, 3, 0)]),
      0.25,
    );
  });

  test("refuses a flat tetrahedron", () => {
    assert.equal(
      readHullSegmentEnclosingParameter([at(0, 0, 0, 0), at(1, 0, 0, 1), at(0, 1, 0, 0), at(1, 1, 0, 1)]),
      null,
    );
  });
});
