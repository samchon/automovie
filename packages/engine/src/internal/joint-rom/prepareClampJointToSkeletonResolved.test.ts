import type { IAutoMovieBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareClampJointToSkeletonResolved } from "./prepareClampJointToSkeletonResolved";

describe("prepareClampJointToSkeletonResolved", (): void => {
  test("clamps against a declared skeleton constraint and falls back to humanoid ROM when constraint is null", (): void => {
    const customBone: IAutoMovieBone = {
      bone: "spine",
      parent: "hips",
      rest: {
        translation: { x: 0, y: 0.1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: {
        flexion: { min: -10, max: 12 },
        abduction: { min: -5, max: 5 },
        twist: { min: -8, max: 8 },
      },
    };
    let rigReads = 0;
    const clampCustom = prepareClampJointToSkeletonResolved("spine", customBone, () => {
      rigReads += 1;
      return undefined;
    });
    assert.equal(rigReads, 1);
    assert.deepEqual(clampCustom({ bone: "spine", flexion: 30, abduction: -20, twist: 15 }), {
      bone: "spine",
      flexion: 12,
      abduction: -5,
      twist: 8,
    });

    // When found is undefined, readJointRomConstraint supplies the humanoid knee flexion table (no abduction/twist).
    const clampDefaultKnee = prepareClampJointToSkeletonResolved("leftLowerLeg", undefined, () => undefined);
    const clampedKnee = clampDefaultKnee({ bone: "leftLowerLeg", flexion: 500, abduction: 30, twist: 30 });
    assert.ok(clampedKnee.flexion! < 200 && clampedKnee.flexion! > 0);
    assert.equal(clampedKnee.abduction, 0);
    assert.equal(clampedKnee.twist, 0);
  });
});
