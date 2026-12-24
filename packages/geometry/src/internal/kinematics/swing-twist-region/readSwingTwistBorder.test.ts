import type { IAutoMovieJointAxes, IAutoMovieJointConstraint } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readSwingTwistBorder } from "./readSwingTwistBorder";

const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const BALL: IAutoMovieJointConstraint = {
  flexion: { min: -10, max: 10 },
  abduction: { min: -10, max: 10 },
  twist: { min: -10, max: 10 },
  swingTwist: { twist: { min: -10, max: 10 }, axes: AXES, border: [40, 80, 60, 20] },
};

describe("readSwingTwistBorder", (): void => {
  test("runs straight between the stated values, and from the last one back to the first", (): void => {
    const table: Float64Array = readSwingTwistBorder(BALL, { axes: structuredClone(AXES) })!;
    assert.deepEqual([0, 45, 90, 180, 270, 315].map((ray) => table[ray]), [40, 60, 80, 60, 20, 30]);
  });

  test("goes no farther than the reach", (): void => {
    const table = readSwingTwistBorder({ ...BALL, swingTwist: { ...BALL.swingTwist!, reach: 50 } }, { axes: AXES })!;
    assert.deepEqual([0, 90, 270].map((ray) => table[ray]), [40, 50, 20]);
  });

  test("leaves a joint that turns about other axes, or states no border, to its intervals", (): void => {
    const other: IAutoMovieJointAxes = { flexion: AXES.abduction, abduction: AXES.twist, twist: AXES.flexion };
    assert.equal(readSwingTwistBorder(BALL, { axes: other }), null);
    assert.equal(readSwingTwistBorder({ ...BALL, swingTwist: { twist: { min: -10, max: 10 } } }, { axes: AXES }), null);
  });
});