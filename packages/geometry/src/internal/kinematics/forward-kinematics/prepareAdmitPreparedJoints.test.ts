import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointPose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareAdmitPreparedJoints } from "./prepareAdmitPreparedJoints";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

const HIPS_BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.HIPS_BONE_INDEX;

// The canonical index of each bone the closure names.
const HIPS: number = HIPS_BONE_INDEX;
const SPINE: number = 1;

describe("prepareAdmitPreparedJoints", () => {
  test("writes compact rows into the supplied buffer and resets the next pose", () => {
    const rest: IAutoMovieTransform = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const skeleton: IAutoMovieSkeleton = {
      id: "admission",
      bones: [
        { bone: "hips", parent: null, rest, constraint: null },
        { bone: "leftHand", parent: "hips", rest, constraint: null },
        { bone: "spine", parent: "hips", rest, constraint: null },
      ],
    };
    const rig = prepareSkeletonRig(
      skeleton,
      undefined,
      undefined,
      indexSkeletonTopology(skeleton),
    );
    const closure = [rig.rows[HIPS]!, rig.rows[SPINE]!];
    const admit = prepareAdmitPreparedJoints(rig, closure);
    const into = new Float64Array(8).fill(123);
    const latest: IAutoMovieJointPose = {
      bone: "spine",
      flexion: 90,
      abduction: null,
      twist: null,
    };
    const joints: IAutoMovieJointPose[] = [
      { ...latest, flexion: -45 },
      { ...latest, bone: "leftHand" },
      latest,
    ];
    const written = admit(joints, into);
    assert.equal(written, into);
    const expected = [0, 0, 0, 1, Math.SQRT1_2, 0, 0, Math.SQRT1_2];
    assert.ok(expected.every((value, i) => nclose(written[i]!, value, 1e-12)));
    const independent = admit(joints);
    assert.equal(admit([], into), into);
    assert.deepEqual([...into], [0, 0, 0, 1, 0, 0, 0, 1]);
    assert.ok(expected.every((value, i) => nclose(independent[i]!, value, 1e-12)));
  });
});
