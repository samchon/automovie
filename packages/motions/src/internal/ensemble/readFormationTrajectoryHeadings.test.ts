import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readFormationTrajectoryHeadings } from "./readFormationTrajectoryHeadings";

const at = (time: number, x: number, z: number): IAutoMovieMotionHumanFormation.ISample => ({ time, x, y: 0, z });

describe("readFormationTrajectoryHeadings", () => {
  test("gives each moving span its heading, 0 toward +Z and 90 toward +X", () => {
    const { before, after } = readFormationTrajectoryHeadings([at(0, 0, 0), at(1, 0, 1), at(2, 1, 1)]);
    assert.deepEqual(before, [0, 90]);
    assert.deepEqual(after, [0, 90]);
  });

  test("fills a stopped span from the previous heading before and the next heading after", () => {
    const { before, after } = readFormationTrajectoryHeadings([at(0, 0, 0), at(1, 0, 1), at(2, 0, 1), at(3, -1, 1)]);
    assert.deepEqual(before, [0, 0, -90]);
    assert.deepEqual(after, [0, -90, -90]);
  });

  test("leaves a span with no movement on its side null", () => {
    const { before, after } = readFormationTrajectoryHeadings([at(0, 0, 0), at(1, 0, 0), at(2, 0, 2)]);
    assert.deepEqual(before, [null, 0]);
    assert.deepEqual(after, [0, 0]);
  });

  test("gives no spans for fewer than two samples", () => {
    assert.deepEqual(readFormationTrajectoryHeadings([at(0, 1, 1)]), { before: [], after: [] });
    assert.deepEqual(readFormationTrajectoryHeadings([]), { before: [], after: [] });
  });
});
