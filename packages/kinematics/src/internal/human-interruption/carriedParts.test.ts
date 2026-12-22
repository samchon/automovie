import type { AutoMovieHumanoidBone as Bone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { carriedParts } from "./carriedParts";

const PARTS: readonly (Bone | "root")[] = [
  "root", "chest", "head", "leftUpperLeg", "leftFoot", "rightUpperLeg", "leftShoulder", "leftHand", "leftIndexDistal", "rightHand",
];
const left = (...[keep, resting]: Parameters<typeof carriedParts>): readonly string[] => {
  const carries = carriedParts(keep, resting);
  return PARTS.filter((part) => !carries(part));
};

describe("carriedParts", () => {
  it("moves everything where nothing is kept and no limb rests", () => {
    assert.deepEqual(left([], []), []);
  });

  it("leaves a resting foot and the root above it, whether the rule names the foot or not", () => {
    for (const keep of [[], ["stanceFoot"]] as const)
      assert.deepEqual(left(keep, ["leftLeg"]), ["root", "leftUpperLeg", "leftFoot"]);
  });

  it("leaves the trunk too where a hand rests", () => {
    assert.deepEqual(left([], ["rightArm"]), ["root", "chest", "head", "rightHand"]);
  });

  it("leaves both arms of a guard and the fingers of a grip", () => {
    assert.deepEqual(left(["guard"], []), ["leftShoulder", "leftHand", "leftIndexDistal", "rightHand"]);
    assert.deepEqual(left(["grip"], []), ["leftIndexDistal"]);
  });
});
