import type {
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieTransform,
} from "@automovie/interface";

import { qclose } from "../../../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../../../test/src/features/internal/vclose";
import { assert, test } from "../../../../../../test/src/support/unit";
import { AutoMovieEngineSkeletonPose } from "../../../kinematics/AutoMovieEngineSkeletonPose";
import { prepareResolveAttachment } from "./prepareResolveAttachment";

const YAW: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};

test("composes a prepared bone's attachment under the actor root", (): void => {
  const hips: IAutoMovieTransform = {
    translation: { x: 1, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const skeleton: IAutoMovieSkeleton = {
    id: "attachment",
    bones: [
      { bone: "hips", parent: null, rest: hips, constraint: null },
      {
        bone: "head",
        parent: "hips",
        rest: { ...hips, translation: { x: 2, y: 1, z: 0 } },
        constraint: null,
      },
    ],
  };
  const rig: IAutoMovieSkeletonPoseResolution.IRig =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(skeleton);
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    rig.prepareBones(["head"]);
  const pose: IAutoMoviePose = {
    skeleton: skeleton.id,
    joints: [],
    root: {
      translation: { x: 3, y: -4, z: 6 },
      rotation: YAW,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const offset: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 2 },
    rotation: YAW,
    scale: { x: 2, y: 3, z: 4 },
  };

  const attach: (source: IAutoMoviePose) => IAutoMovieTransform =
    prepareResolveAttachment(
      skeleton,
      { parentBone: "head", offset },
      undefined,
      undefined,
      demand,
    );
  const resolved: IAutoMovieTransform = attach(pose);
  assert.ok(vclose(resolved.translation, { x: 5, y: -3, z: 3 }, 1e-12));
  assert.ok(qclose(resolved.rotation, { x: 0, y: 1, z: 0, w: 0 }, 1e-12));
  assert.deepEqual(resolved.scale, { x: 2, y: 3, z: 4 });
  assert.notEqual(resolved.scale, offset.scale);
});
