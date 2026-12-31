import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieSkinRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindHumanTube } from "../../internal/test/skin-rig/bindHumanTube";
import { AutoMovieHumanoidBoneParents } from "../../kinematics/skeleton/AutoMovieHumanoidBoneParents";
import { listHumanClinicalJoints } from "./listHumanClinicalJoints";

const rig: IAutoMovieSkinRig = bindHumanTube(false).skin.model.rig!;

test("a shoulder is stated by its clinical angles against the trunk, however far the arm takes its girdle", (): void => {
  const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(rig);
  for (const asked of [{ flexion: 30, abduction: 25, twist: 10 }, { flexion: 0, abduction: 120, twist: 0 }])
  for (const bone of ["leftUpperArm", "rightUpperArm"]) {
    const { state } = listHumanClinicalJoints(rig).find((joint) => joint.bone === bone)!;
    const values = state(asked);
    assert.deepEqual(values.map(({ coordinate }) => coordinate.axis), ["x", "y", "twist"]);
    const posed: AutoMovieGeometryRigPoseOperations.IPosedRig = poser.pose({ root: null, values });
    const { id } = rig.readings!.find(({ joint }) => joint === bone)!;
    // The girdle put back to its rest leaves the angles against the trunk.
    const girdle: number = poser.rig.links[poser.rig.links.findIndex((link) => link.id === bone)]!.parent;
    const [from, to]: [number, number] = [7 * girdle + 3, 7 * girdle + 7];
    const frames: Float64Array = Float64Array.from(posed.frames);
    if (asked.abduction > 90) assert.notDeepEqual(frames.slice(from, to), poser.rest.frames.slice(from, to));
    frames.set(poser.rest.frames.slice(from, to), from);
    for (const [axis, angle] of Object.entries(asked))
      assert.ok(Math.abs(poser.valueOf({ of: id, axis })!({ ...posed, frames }) - angle) < 1e-6, `${bone} ${axis}`);
  }
});

test("only bones are listed, and no link that merely carries skin", (): void => {
  for (const { bone } of listHumanClinicalJoints(rig)) assert.ok(bone in AutoMovieHumanoidBoneParents, bone);
});
