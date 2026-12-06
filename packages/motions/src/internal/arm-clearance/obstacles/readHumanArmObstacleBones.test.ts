import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { readHumanArmObstacleBones } from "./readHumanArmObstacleBones";

const BODY: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "leftUpperLeg",
  "rightUpperLeg",
  "leftLowerLeg",
  "rightLowerLeg",
  "leftFoot",
  "rightFoot",
  "leftToes",
  "rightToes",
];
const LEFT: readonly AutoMovieHumanoidBone[] = [
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
];
const RIGHT: readonly AutoMovieHumanoidBone[] = [
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
];

describe("arm clearance obstacle demand", () => {
  it("reads the trunk and both complete legs before any fitted arms", () => {
    assert.deepEqual(readHumanArmObstacleBones(), BODY);
    assert.deepEqual(readHumanArmObstacleBones(["left"]), [...BODY, ...LEFT]);
    assert.deepEqual(readHumanArmObstacleBones(["right"]), [...BODY, ...RIGHT]);
  });

  it("uses one stable subset for the same sides, regardless of input order", () => {
    const both: readonly AutoMovieHumanoidBone[] = readHumanArmObstacleBones([
      "right",
      "left",
      "right",
    ]);

    assert.deepEqual(both, [...BODY, ...LEFT, ...RIGHT]);
    assert.strictEqual(readHumanArmObstacleBones(["left", "right"]), both);
  });
});
