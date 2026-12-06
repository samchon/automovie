import { AutoMovieEngineKinematics, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { QUADRUPED_SKELETON_BONES } from "./QUADRUPED_SKELETON_BONES";
import { prepareOfQuadrupedSkeletonArchetype } from "./prepareOfQuadrupedSkeletonArchetype";

describe("prepareOfQuadrupedSkeletonArchetype", (): void => {
  test("reads the full quadruped hierarchy and reconstructs neutral world joint positions via FK", (): void => {
    const horse = AutoMovieArchetypeHorse.create({ tack: "bare" }, 19);
    const readRig = prepareOfQuadrupedSkeletonArchetype(horse);
    const rig = readRig(horse);

    assert.equal(rig.id, `${horse.id}/quadruped`);
    assert.equal(rig.bones.length, QUADRUPED_SKELETON_BONES.length);
    const parents = new Map(rig.bones.map((bone) => [bone.bone, bone.parent]));
    assert.equal(parents.get("trunk"), null);
    assert.equal(parents.get("hindquarters"), "trunk");
    assert.equal(parents.get("neck"), "trunk");
    assert.equal(parents.get("head"), "neck");
    assert.equal(parents.get("tail"), "hindquarters");
    assert.equal(parents.get("leftForeScapula"), "trunk");
    assert.equal(parents.get("leftForeHumerus"), "leftForeScapula");
    assert.equal(parents.get("leftHindFemur"), "hindquarters");

    // Forward kinematics at rest must recover the same bone positions on a second read.
    const reader = AutoMovieEngineKinematics.prepareArticulatedRig(rig);
    const frames = reader.demand().read();
    const again = AutoMovieEngineKinematics.prepareArticulatedRig(readRig(horse)).demand().read();
    for (let i = 0; i < frames.length; ++i) {
      const a = frames[i];
      const b = again[i];
      assert.ok(a !== undefined && b !== undefined);
      assert.ok(AutoMovieEngineVector3.distance(a.translation, b.translation) <= 1e-12);
    }
  });
});
