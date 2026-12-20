import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { subtreeSolvePhysicalTargetForest } from "./subtreeSolvePhysicalTargetForest";

describe("subtreeSolvePhysicalTargetForest", () => {
  const children = new Map([
    ["hips", ["spine", "left-leg"]],
    ["spine", ["left-arm", "right-arm"]],
    ["left-arm", ["left-hand"]],
  ]);

  test("lists a bone and its descendants depth first in joint order", () => {
    assert.deepEqual(subtreeSolvePhysicalTargetForest(children, "spine"), ["spine", "left-arm", "left-hand", "right-arm"]);
  });

  test("lists a leaf alone", () => {
    assert.deepEqual(subtreeSolvePhysicalTargetForest(children, "left-leg"), ["left-leg"]);
  });
});
