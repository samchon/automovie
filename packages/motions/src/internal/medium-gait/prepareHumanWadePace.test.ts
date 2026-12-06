import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, describe, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { prepareSum } from "../aquatic-motion/human-water/prepareSum";
import { WADE_DEPTH } from "./human-medium-walk-data/WADE_DEPTH";
import { WADE_SHARE } from "./human-medium-walk-data/WADE_SHARE";
import { prepareHumanWadePace } from "./prepareHumanWadePace";

/** The tolerance of a square root of a drag ratio. */
const ROUNDING: number = 1e-12;

describe("prepareHumanWadePace", () => {
  let body: IAutoMovieMotionHumanBody;
  let bones: IAutoMovieResolvedBones;
  // The forward drag a unit forward speed meets at a depth, newtons.
  let drag: (depth: number) => number;
  before(async () => {
    body = await humanFixtureBody("m-average");
    bones = body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose);
    drag = (depth: number): number =>
      AutoMovieEngineVector3.length(prepareSum(body, { surface: depth })(bones, { x: 0, y: 0, z: 1 }).drag);
  });

  test("walks the measured share at the measured depth and slower in deeper water", () => {
    const pace = prepareHumanWadePace(body, bones, 0);
    assert.ok(Math.abs(pace(drag(WADE_DEPTH)) - WADE_SHARE) <= ROUNDING);
    assert.ok(pace(drag(WADE_DEPTH + 0.1)) < WADE_SHARE);
  });

  test("goes as the inverse root of the drag and never above the land pace", () => {
    const pace = prepareHumanWadePace(body, bones, 0);
    const measured: number = drag(WADE_DEPTH);
    assert.ok(Math.abs(pace(4 * measured) - WADE_SHARE / 2) <= ROUNDING);
    assert.equal(pace(measured * WADE_SHARE * WADE_SHARE / 4), 1);
    assert.equal(pace(0), 1);
  });

  test("calibrates on the measured depth above the given floor", () => {
    assert.ok(Math.abs(prepareHumanWadePace(body, bones, -0.3)(drag(WADE_DEPTH - 0.3)) - WADE_SHARE) <= ROUNDING);
  });
});
