import type { IAutoMovieHumanConicPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicPosePath } from "./humanConicPosePath";
import { humanConicPoseShare } from "./humanConicPoseShare";

describe("humanConicPosePath", () => {
  test("walks a straight joint's half as plain line, keeping the polyline's length", () => {
    const path: IAutoMovieHumanConicPose.IPath = humanConicPosePath(
      [
        [0, 0, 0],
        [10, 0, 0],
        [20, 0, 0],
      ],
      [2],
    );
    assert.deepEqual(path, { lengths: [10, 10], angles: [0], halves: [2], setbacks: [2], starts: [8], total: 20 });
  });

  test("starts each turn a set-back before its centre and spans it by twice its half", () => {
    const g: number = humanConicPoseShare(Math.PI / 2);
    const path: IAutoMovieHumanConicPose.IPath = humanConicPosePath(
      [
        [0, 0, 0],
        [10, 0, 0],
        [10, 10, 0],
        [0, 10, 0],
      ],
      [1, 0.5],
    );
    assert.deepEqual(path.lengths, [10, 10, 10]);
    assert.deepEqual(path.setbacks, [g, 0.5 * g]);
    // The second run lies between the two set-backs; each turn's arc replaces both its set-backs.
    assert.ok(Math.abs(path.starts[0]! - (10 - g)) < 1e-12);
    assert.ok(Math.abs(path.starts[1]! - (10 - g + 2 + 10 - g - 0.5 * g)) < 1e-12);
    assert.ok(Math.abs(path.total - (30 - 2 * g - g + 2 + 1)) < 1e-12);
  });

  test("copies the given halves", () => {
    const given: number[] = [1];
    const path: IAutoMovieHumanConicPose.IPath = humanConicPosePath(
      [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
      ],
      given,
    );
    assert.notEqual(path.halves, given);
  });
});
