import { AutoMovieGeometryRigPoseOperations as RigPose } from "@automovie/geometry";
import type { IAutoMovieSkinRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanSkinTube } from "../../internal/test/skin-rig/prepareHumanSkinTube";
import { AutoMovieHumanoidBoneParents } from "../../kinematics/skeleton/AutoMovieHumanoidBoneParents";
import { listHumanClinicalJoints } from "./listHumanClinicalJoints";

const rig: IAutoMovieSkinRig = prepareHumanSkinTube(false).skin.model.rig!;

test("a shoulder is stated by its clinical angles, as the rig reads them of its ball", (): void => {
  const poser: RigPose.IRigPoser = RigPose.prepareRigPoser(rig);
  const asked = { flexion: 30, abduction: 25, twist: 10 };
  for (const bone of ["leftUpperArm", "rightUpperArm"]) {
    const { state } = listHumanClinicalJoints(rig).find((joint) => joint.bone === bone)!;
    const values = state(asked);
    assert.deepEqual(values.map(({ coordinate }) => coordinate.axis), ["x", "y", "twist"]);
    const posed: RigPose.IPosedRig = poser.pose({ root: null, values });
    const { id } = rig.readings!.find(({ joint }) => joint === bone)!;
    for (const [axis, angle] of Object.entries(asked))
      assert.ok(Math.abs(poser.valueOf({ of: id, axis })!(posed) - angle) < 1e-6, `${bone} ${axis}`);
  }
});

test("only bones are listed, and no link that merely carries skin", (): void => {
  for (const { bone } of listHumanClinicalJoints(rig)) assert.ok(bone in AutoMovieHumanoidBoneParents, bone);
});
