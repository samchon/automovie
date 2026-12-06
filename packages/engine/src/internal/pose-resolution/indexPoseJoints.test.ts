import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexPoseJoints } from "./indexPoseJoints";
import type { IAutoMovieBone, IAutoMovieJointPose, IAutoMovieTransform } from "@automovie/interface";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";

describe("indexPoseJoints", (): void => {
  test("tables each joint's angles at its bone index, with null read as zero", (): void => {
    const table = indexPoseJoints({
      skeleton: "s",
      root: null,
      joints: [
        { bone: "spine", flexion: 10, abduction: null, twist: -5 },
        { bone: "hips", flexion: null, abduction: 2, twist: null },
      ],
    });
    // BONE_NAMES places hips at 0 and spine at 1.
    assert.deepEqual(table[0], [0, 2, 0]);
    assert.deepEqual(table[1], [10, 0, -5]);
    assert.equal(table[2], undefined);
  });

  test("keeps the later of two joints on one bone", (): void => {
    const table = indexPoseJoints({
      skeleton: "s",
      root: null,
      joints: [
        { bone: "hips", flexion: 1, abduction: 1, twist: 1 },
        { bone: "hips", flexion: 2, abduction: 2, twist: 2 },
      ],
    });
    assert.deepEqual(table[0], [2, 2, 2]);
  });
});

const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("pose joint channels", () => {
  test("indexes the last joint at a bone and gives null channels zero", () => {
    const joints: IAutoMovieJointPose[] = [
      { bone: "hips", flexion: 42, abduction: 0, twist: 0 },
      { bone: "spine", flexion: null, abduction: -5, twist: null },
      { bone: "hips", flexion: 6, abduction: 7, twist: 8 },
    ];
    const pose = { skeleton: "channels", root: null, joints };
    const table = indexPoseJoints(pose);
    assert.deepEqual(table[BONE_INDEX.hips], [6, 7, 8]);
    assert.deepEqual(table[BONE_INDEX.spine], [0, -5, 0]);
    assert.equal(table[BONE_INDEX.chest], undefined);
    table[BONE_INDEX.hips]![0] = 100;
    assert.deepEqual(
      indexPoseJoints(pose)[
        BONE_INDEX.hips
      ],
      [6, 7, 8],
    );
  });
});
