import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import { subtreeSolvePhysicalTargetForest } from "./subtreeSolvePhysicalTargetForest";

describe("subtreeSolvePhysicalTargetForest", () => {
  const joint = (parent: string, child: string): IAutoMoviePhysicalJoint =>
    ({ parent, child }) as IAutoMoviePhysicalJoint;
  const joints = [
    joint("hips", "spine"),
    joint("spine", "left-arm"),
    joint("left-arm", "left-hand"),
    joint("spine", "right-arm"),
    joint("hips", "left-leg"),
  ];

  test("lists a bone and its descendants depth first in joint order", () => {
    assert.deepEqual(subtreeSolvePhysicalTargetForest(joints, "spine"), ["spine", "left-arm", "left-hand", "right-arm"]);
  });

  test("lists a leaf alone", () => {
    assert.deepEqual(subtreeSolvePhysicalTargetForest(joints, "left-leg"), ["left-leg"]);
  });
});
