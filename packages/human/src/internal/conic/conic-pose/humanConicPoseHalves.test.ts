import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicPoseHalves } from "./humanConicPoseHalves";
import { humanConicPoseShare } from "./humanConicPoseShare";

describe("humanConicPoseHalves", () => {
  const reference: AutoMovieVector3Tuple[] = [
    [0, 0, 0],
    [10, 0, 0],
    [10, 10, 0],
    [20, 10, 0],
  ];

  test("returns the given halves themselves where no angle changes", () => {
    const given: number[] = [1.5, 2];
    // A translated and longer path keeps both right angles.
    const moved: AutoMovieVector3Tuple[] = [
      [5, 5, 5],
      [25, 5, 5],
      [25, 12, 5],
      [30, 12, 5],
    ];
    assert.equal(humanConicPoseHalves(reference, given, moved), given);
  });

  test("scales a turned joint's half so its set-back stays, and keeps the unturned one", () => {
    const given: number[] = [1.5, 2];
    // The first joint opens from a right angle to 45 degrees; the second stays square.
    const posed: AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [10, 0, 0],
      [20, 10, 0],
      [10, 20, 0],
    ];
    const halves: number[] = humanConicPoseHalves(reference, given, posed);
    assert.notEqual(halves, given);
    assert.ok(Math.abs(halves[0]! * humanConicPoseShare(Math.PI / 4) - 1.5 * humanConicPoseShare(Math.PI / 2)) < 1e-12);
    assert.ok(halves[0]! > 1.5);
    assert.equal(halves[1], 2);
  });
});
