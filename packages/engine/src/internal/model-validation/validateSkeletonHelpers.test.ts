import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieHelperBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { HELPER_TEST_SKELETON } from "../test/helper-joints/HELPER_TEST_SKELETON";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateSkeletonHelpers } from "./validateSkeletonHelpers";

const HELPERS: readonly IAutoMovieHelperBone[] = HELPER_TEST_SKELETON.helpers!;

function paths(helpers: readonly IAutoMovieHelperBone[]): string[] {
  const out = new AutoMovieEngineViolationCollector();
  const skeleton: IAutoMovieSkeleton = { ...HELPER_TEST_SKELETON, helpers: [...helpers] };
  validateSkeletonHelpers(skeleton, "$skeleton", out);
  return out.items.map((item) => item.path);
}

function edit(index: number, change: Partial<IAutoMovieHelperBone>): IAutoMovieHelperBone[] {
  return HELPERS.map((helper, i) => (i === index ? { ...helper, ...change } : helper));
}

describe("validateSkeletonHelpers", (): void => {
  test("admits helpers chained from bones and earlier helpers", (): void => {
    assert.deepEqual(paths(HELPERS), []);
  });

  test("refuses a name that collides with a bone or repeats", (): void => {
    assert.deepEqual(paths(edit(0, { bone: "head" as AutoMovieSkinJoint as AutoMovieSkinHelperBone })), ["$skeleton.helpers[0].bone"]);
    assert.deepEqual(paths(edit(1, { bone: "leftUpperLid" })), ["$skeleton.helpers[1].bone", "$skeleton.helpers[2].parent"]);
  });

  test("refuses a parent declared after the helper or nowhere", (): void => {
    assert.deepEqual(paths([HELPERS[2]!, HELPERS[1]!]), ["$skeleton.helpers[0].parent"]);
    assert.deepEqual(paths(edit(0, { parent: "chest" })), ["$skeleton.helpers[0].parent"]);
  });

  test("refuses an inverted angle range, an inverted or non-finite slide and an unknown follow source", (): void => {
    assert.deepEqual(paths(edit(0, { constraint: { flexion: { min: 50, max: -30 }, abduction: null, twist: null } })), ["$skeleton.helpers[0].constraint.flexion"]);
    assert.deepEqual(paths(edit(1, { slide: { min: { x: 0, y: 0, z: 0.01 }, max: { x: 0, y: 0, z: 0.02 } } })), ["$skeleton.helpers[1].slide.min.z"]);
    assert.deepEqual(paths(edit(1, { slide: { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: Number.NaN } } })), ["$skeleton.helpers[1].slide.max.z"]);
    assert.deepEqual(paths(edit(0, { follow: { source: "rightEye", terms: [] } })), ["$skeleton.helpers[0].follow.source"]);
  });
});
