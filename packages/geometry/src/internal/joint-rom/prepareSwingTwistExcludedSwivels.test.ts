import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareSwingTwistExcludedSwivels } from "./prepareSwingTwistExcludedSwivels";

const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;

const GATED: IAutoMovieJointConstraint = {
  flexion: { min: -90, max: 90 },
  abduction: { min: -90, max: 90 },
  twist: { min: -30, max: 30 },
  swingTwist: { twist: { min: -30, max: 30 }, reach: 60 },
};
const JOINT: IAutoMovieJointRotationFrame = { axes: DEFAULT_JOINT_AXES };

function about(axis: "x" | "y"): (angle: number) => IAutoMovieQuaternion {
  return (angle: number): IAutoMovieQuaternion => {
    const sine: number = Math.sin((angle * Math.PI) / 360);
    return {
      x: axis === "x" ? sine : 0,
      y: axis === "y" ? sine : 0,
      z: 0,
      w: Math.cos((angle * Math.PI) / 360),
    };
  };
}

describe("prepareSwingTwistExcludedSwivels", (): void => {
  const excludedOf = prepareSwingTwistExcludedSwivels({
    basis: DEFAULT_JOINT_AXES,
    constraint: GATED,
    joint: JOINT,
  });

  test("excludes intervals strictly inside refused twist or swing regions and keeps legal brackets", (): void => {
    const twistExcluded = excludedOf(about("y"));
    assert.equal(twistExcluded(80, 280), true);
    assert.equal(twistExcluded(-20, 20), false);
    assert.equal(twistExcluded(20, 120), false);

    const swingExcluded = excludedOf(about("x"));
    assert.equal(swingExcluded(85, 275), true);
    assert.equal(swingExcluded(-30, 30), false);
  });

  test("excludes no interval when the joint has no swing-twist gate", (): void => {
    const unexcluded = prepareSwingTwistExcludedSwivels({
      basis: DEFAULT_JOINT_AXES,
      constraint: { ...GATED, swingTwist: null },
      joint: JOINT,
    })(about("y"));
    assert.equal(unexcluded(90, 270), false);
  });
});
