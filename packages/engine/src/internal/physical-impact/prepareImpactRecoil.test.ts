import type {
  IAutoMovieBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareImpactRecoil } from "./prepareImpactRecoil";

const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("prepareImpactRecoil", () => {
  it("attenuates a push down the chain by the falloff per link", () => {
    const skeleton = rig(bone("spine", null), bone("chest", "spine"));
    const stopped = prepareImpactRecoil(["spine", "chest"], skeleton, 0)({ flexion: 10 });
    const kept = prepareImpactRecoil(["spine", "chest"], skeleton, 1)({ flexion: 10 });
    assert.deepEqual(
      [stopped.joints[0]!.flexion, stopped.joints[1]!.flexion, kept.joints[0]!.flexion, kept.joints[1]!.flexion],
      [10, null, 10, 10],
    );
  });

  it("refuses a falloff outside [0, 1]", () => {
    const skeleton = rig(bone("spine", null), bone("chest", "spine"));
    for (const falloff of [Infinity, -0.1, 1.1])
      assert.throws(() => prepareImpactRecoil(["spine", "chest"], skeleton, falloff)({ flexion: 10 }));
  });

  it("clamps each link to its own range of motion", () => {
    const skeleton = rig(
      bone("spine", null, {
        flexion: { min: -30, max: 40 },
        abduction: { min: -15, max: 15 },
        twist: { min: -20, max: 20 },
      }),
      bone("chest", "spine"),
    );
    // Falloff 0.6 scales (200, 100) to (120, 60) at the chest, still above the
    // humanoid chest's flexion 40 and abduction 25.
    const [spine, chest] = prepareImpactRecoil(["spine", "chest"], skeleton, 0.6)({
      flexion: 200,
      abduction: 100,
      twist: 10,
    }).joints;
    near(spine!.flexion, 40);
    near(spine!.abduction, 15);
    near(spine!.twist, 10);
    near(chest!.flexion, 40);
    near(chest!.abduction, 25);
    near(prepareImpactRecoil(["spine"], skeleton, 1)({ flexion: -200 }).joints[0]!.flexion, -30);
    near(prepareImpactRecoil(["leftHand"], skeleton, 0.6)({ abduction: 15 }).joints[0]!.abduction, 15);
  });

  it("forces an immobile elbow abduction to zero and pulls a hip inside its cone", () => {
    const elbow = prepareImpactRecoil(["leftLowerArm"], rig(bone("leftLowerArm", null)), 1)({ abduction: 8 });
    const hip = prepareImpactRecoil(["leftUpperLeg"], rig(bone("leftUpperLeg", null)), 1)({
      flexion: 120,
      abduction: 45,
    });
    near(elbow.joints[0]!.abduction, 0);
    assert.ok(hip.joints[0]!.flexion! < 120);
    assert.ok(hip.joints[0]!.abduction! < 45);
  });

  it("leaves untouched axes at rest even where the range excludes zero", () => {
    const skeleton = rig(
      bone("leftLowerArm", null, {
        flexion: { min: 10, max: 145 },
        abduction: { min: 5, max: 30 },
        twist: null,
      }),
      bone("leftHand", "leftLowerArm", {
        flexion: { min: 10, max: 90 },
        abduction: null,
        twist: null,
      }),
    );
    const twisted = prepareImpactRecoil(["leftLowerArm"], skeleton, 1)({ twist: 8 });
    const zero = prepareImpactRecoil(["leftLowerArm"], skeleton, 1)({ flexion: 0 });
    const pushed = prepareImpactRecoil(["leftLowerArm"], skeleton, 1)({ flexion: 200, abduction: 1 });
    const downstream = prepareImpactRecoil(["leftLowerArm", "leftHand"], skeleton, 0)({ flexion: 50 });
    assert.deepEqual(
      [twisted.joints[0]!.flexion, twisted.joints[0]!.abduction, zero.joints[0]!.flexion, downstream.joints[1]!.flexion],
      [null, null, null, null],
    );
    near(twisted.joints[0]!.twist, 0);
    near(pushed.joints[0]!.flexion, 145);
    near(pushed.joints[0]!.abduction, 5);
    near(downstream.joints[0]!.flexion, 50);
  });
});

function rig(...bones: IAutoMovieBone[]): IAutoMovieSkeleton {
  return { id: "recoil-rig", bones };
}

function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  constraint: IAutoMovieBone["constraint"] = null,
): IAutoMovieBone {
  return { bone: name, parent, rest: REST, constraint };
}

function near(angle: number | null | undefined, expected: number): void {
  assert.ok(
    angle !== null && angle !== undefined && Math.abs(angle - expected) <= 1e-9,
    `${angle} vs ${expected}`,
  );
}
