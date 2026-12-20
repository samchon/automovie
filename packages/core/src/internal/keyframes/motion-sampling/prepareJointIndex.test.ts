import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePose } from "@automovie/interface";

import { prepareJointIndex } from "./prepareJointIndex";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

describe("prepareJointIndex", () => {
  test("keeps each bone's last record at the bone's index", () => {
    const pose: IAutoMoviePose = {
      skeleton: "human",
      joints: [
        { bone: "neck", flexion: 10, abduction: null, twist: null },
        { bone: "head", flexion: null, abduction: 5, twist: null },
        { bone: "neck", flexion: 20, abduction: null, twist: null },
      ],
      root: null,
    };
    const index = prepareJointIndex(pose);
    assert.equal(index.pose, pose);
    assert.equal(index.joints, pose.joints);
    assert.equal(index.byBone[BONE_INDEX.neck], pose.joints[2]);
    assert.equal(index.byBone[BONE_INDEX.head], pose.joints[1]);
    assert.equal(index.byBone[BONE_INDEX.hips], undefined);
  });
});
