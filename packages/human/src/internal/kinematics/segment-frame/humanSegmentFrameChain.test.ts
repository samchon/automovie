import type { IAutoMovieHumanSegmentFrame, IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameChain } from "./humanSegmentFrameChain";

// A root a quarter turn about Z at (10, 20, 30), and a child whose parent-local origin is (2, 3, 5).
const ROOT: IAutoMovieHumanSegmentFrame = {
  origin: [10, 20, 30],
  axes: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
};
const CHILD: IAutoMovieHumanSegmentFrame = {
  origin: [7, 22, 35],
  axes: [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
};

describe("humanSegmentFrameChain", () => {
  test("keeps a root in figure coordinates and writes a child in its parent's frame", () => {
    const joints: IAutoMovieHumanSegmentJoint[] = humanSegmentFrameChain([
      { name: "root", parent: null, frame: ROOT },
      { name: "child", parent: "root", frame: CHILD },
    ]);
    assert.deepEqual(joints, [
      { name: "root", parent: null, offset: [10, 20, 30], rotation: [[0, -1, 0], [1, 0, 0], [0, 0, 1]] },
      { name: "child", parent: "root", offset: [2, 3, 5], rotation: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] },
    ]);
  });

  test("copies the root origin instead of sharing it", () => {
    const [root] = humanSegmentFrameChain([{ name: "root", parent: null, frame: ROOT }]);
    assert.notEqual(root!.offset, ROOT.origin);
  });

  test("refuses a child listed before its parent", () => {
    assert.throws(
      () =>
        humanSegmentFrameChain([
          { name: "child", parent: "root", frame: CHILD },
          { name: "root", parent: null, frame: ROOT },
        ]),
      /Segment child precedes its parent root/,
    );
  });
});
