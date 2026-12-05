import type {
  IAutoMovieJointPose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { nclose } from "../../../../../../test/src/features/internal/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import { prepareAdmitPreparedJoints } from "./prepareAdmitPreparedJoints";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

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
      AutoMovieEngineKinematics.indexSkeletonTopology(skeleton),
    );
    const closure = [rig.rows[AutoMovieEngineBoneIndex.hips]!, rig.rows[AutoMovieEngineBoneIndex.spine]!];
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
