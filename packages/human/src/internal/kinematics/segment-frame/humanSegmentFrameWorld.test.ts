import type { AutoMovieMatrix3Tuple, IAutoMovieHumanSegmentFrame, IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameWorld } from "./humanSegmentFrameWorld";

const IDENTITY: AutoMovieMatrix3Tuple = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// A root a quarter turn about Z at (10, 20, 30) and a child a quarter turn about X at (2, 3, 5) in it.
const JOINTS: IAutoMovieHumanSegmentJoint[] = [
  { name: "root", parent: null, offset: [10, 20, 30], rotation: [[0, -1, 0], [1, 0, 0], [0, 0, 1]] },
  { name: "child", parent: "root", offset: [2, 3, 5], rotation: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] },
];
const ROOT: IAutoMovieHumanSegmentFrame = { origin: [10, 20, 30], axes: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]] };

describe("humanSegmentFrameWorld", () => {
  test("rebuilds the reference frames when no rotation is replaced", () => {
    const frames: Map<string, IAutoMovieHumanSegmentFrame> = humanSegmentFrameWorld(JOINTS, () => undefined);
    assert.deepEqual(frames.get("root"), ROOT);
    assert.deepEqual(frames.get("child"), { origin: [7, 22, 35], axes: [[0, 1, 0], [0, 0, 1], [1, 0, 0]] });
  });

  test("replaces a joint's reference rotation instead of multiplying it", () => {
    const frames: Map<string, IAutoMovieHumanSegmentFrame> = humanSegmentFrameWorld(JOINTS, (name: string) =>
      name === "child" ? IDENTITY : undefined,
    );
    assert.deepEqual(frames.get("child"), { origin: [7, 22, 35], axes: ROOT.axes });
  });

  test("refuses a joint listed before its parent", () => {
    assert.throws(() => humanSegmentFrameWorld([JOINTS[1]!, JOINTS[0]!], () => undefined), /Joint child precedes its parent root/);
  });
});
