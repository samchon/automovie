import type { IAutoMovieMotionError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { mirrorHumanArmRefusal } from "./mirrorHumanArmRefusal";

test("a mirrored refusal tells its nearest trial's sides in the author's world", (): void => {
  const refusal: IAutoMovieMotionError = toHumanMotionError({
    kind: "reach",
    axis: "target",
    value: 111.6,
    reason: "a task point of the left hand 111.6 mm off its asked place",
    fix: "give the obstructed span a clear waypoint",
    nearest: {
      axis: "region",
      value: 25.6,
      reason: "head 25.6 mm inside leftLowerArm",
    },
  });
  const mirrored: IAutoMovieMotionError = mirrorHumanArmRefusal(refusal);
  assert.equal(mirrored.reason, "a task point of the right hand 111.6 mm off its asked place");
  assert.deepEqual(mirrored.nearest, {
    axis: "region",
    value: 25.6,
    reason: "head 25.6 mm inside rightLowerArm",
  });
});
