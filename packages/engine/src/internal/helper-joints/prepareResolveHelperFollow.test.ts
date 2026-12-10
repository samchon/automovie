import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { describe, test } from "vitest";
import type { IAutoMovieHelperPose, IAutoMoviePose } from "@automovie/interface";

import { prepareResolveExpressionJoints } from "../expression-joints/prepareResolveExpressionJoints";
import { HELPER_TEST_SKELETON } from "../test/helper-joints/HELPER_TEST_SKELETON";
import { prepareResolveHelperFollow } from "./prepareResolveHelperFollow";

function pose(eye: number | null, lid?: number): IAutoMoviePose {
  return {
    skeleton: HELPER_TEST_SKELETON.id,
    root: null,
    joints:
      eye === null ? [] : [{ bone: "leftEye", flexion: eye, abduction: null, twist: null }],
    ...(lid === undefined
      ? {}
      : { helpers: [{ bone: "leftUpperLid", flexion: lid, abduction: null, twist: null }] }),
  };
}

function lid(followed: IAutoMoviePose): number {
  const found: IAutoMovieHelperPose | undefined = followed.helpers?.find(
    (h: IAutoMovieHelperPose): boolean => h.bone === "leftUpperLid",
  );
  return found?.flexion ?? 0;
}

describe("prepareResolveHelperFollow", (): void => {
  const follow = prepareResolveHelperFollow(HELPER_TEST_SKELETON);

  test("adds the share of the source angle its sign selects", (): void => {
    nclose(lid(follow(pose(20))), 10, 1e-12);
    nclose(lid(follow(pose(-20))), -5, 1e-12);
  });

  test("adds to the helper's own angle and clamps the sum to its constraint", (): void => {
    nclose(lid(follow(pose(20, 30))), 40, 1e-12);
    // 30 + 60 * 0.5 = 60 holds at 50.
    nclose(lid(follow(pose(60, 30))), 50, 1e-12);
  });

  test("follows a source angle a channel gave as it follows a posed one", (): void => {
    const express = prepareResolveExpressionJoints(HELPER_TEST_SKELETON, [
      { channel: "eyeLookDownLeft", joint: "leftEye", flexion: 40, abduction: 0, twist: 0 },
    ]);
    const channeled: IAutoMoviePose = express({
      pose: pose(null),
      expression: {
        preset: "neutral",
        intensity: 0,
        blendshapes: [{ channel: "eyeLookDownLeft", weight: 0.5 }],
      },
    }).pose;
    nclose(lid(follow(channeled)), lid(follow(pose(20))), 1e-12);
    nclose(lid(follow(channeled)), 10, 1e-12);
  });

  test("returns the pose itself when no source angle moves a follower", (): void => {
    const still: IAutoMoviePose = pose(null, 30);
    assert.equal(follow(still), still);
    const level: IAutoMoviePose = pose(0);
    assert.equal(follow(level), level);
  });
});
