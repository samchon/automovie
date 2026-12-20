import type { IAutoMovieSkeleton } from "@automovie/interface";

import { AutoMovieGeometryTransform as Transform } from "../../math/algebra/AutoMovieGeometryTransform";
import assert from "node:assert/strict";
import { test } from "vitest";

import { validatePose } from "./validatePose";

test("sparse poses retain independent ROM, membership and scalar findings", () => {
  const skeleton: IAutoMovieSkeleton = { id: "actor", bones: [
    { bone: "leftFoot", parent: "hips", rest: Transform.identity(), constraint: {
      flexion: { min: -5, max: 5 }, twist: null, abduction: null,
    } },
    { bone: "hips", parent: null, rest: Transform.identity(), constraint: null },
  ] };
  const foot = { bone: "leftFoot", flexion: 5, twist: null, abduction: null } as const;
  const pose = { skeleton: "actor", root: null, joints: [foot] };
  assert.ok(validatePose(pose, skeleton).success);
  const result = validatePose({ ...pose, skeleton: "wrong", joints: [
    { ...foot, flexion: 6 }, foot, { ...foot, bone: "neck", twist: NaN },
  ] }, skeleton);
  assert.ok(!result.success);
  assert.equal(result.errors.length, 5);
});
