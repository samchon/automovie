import type { IAutoMovieMotionHumanRange } from "@automovie/interface";
import { AutoMovieMotionHumanLimits } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../test/src/features/internal/nclose";

test("attaches a narrower clinical range and refuses invalid bounds", () => {
  const check = (
    props: IAutoMovieMotionHumanRange.ILimit,
    expected: number | null,
  ): void => {
    const actual: number | null = AutoMovieMotionHumanLimits.limit(props);
    assert.ok(
      expected === null
        ? actual === null
        : actual !== null && nclose(actual, expected, 0),
      `${props.bone} ${props.motion} has limit ${expected}`,
    );
  };

  check({ bone: "leftUpperArm", motion: "flexion" }, 180);
  check({ bone: "leftUpperArm", motion: "extension" }, -60);
  check({ bone: "leftUpperArm", motion: "abduction" }, 180);
  check({ bone: "leftUpperArm", motion: "adduction" }, -30);
  check({ bone: "leftUpperArm", motion: "external" }, 90);
  check({ bone: "leftUpperArm", motion: "internal" }, -90);
  check({ bone: "leftHand", motion: "abduction" }, 20);
  check({ bone: "hips", motion: "flexion" }, null);
  check({ bone: "leftLowerArm", motion: "abduction" }, null);
  check({ bone: "leftLowerArm", motion: "flexion" }, 150);
  check({ bone: "leftLowerArm", motion: "extension" }, null);
});
