import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieResolvedBones } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePin } from "./preparePin";

test("frees a knee's thigh and shank and pins any other bone with no limb", () => {
  assert.deepEqual(preparePin("leftLowerLeg").limb, ["leftUpperLeg", "leftLowerLeg"]);
  assert.deepEqual(preparePin("rightLowerLeg").limb, ["rightUpperLeg", "rightLowerLeg"]);
  assert.deepEqual(preparePin("hips").limb, []);
});

test("targets the bone where the read bones place it", () => {
  const at = { x: 1, y: 2, z: 3 };
  const bones = [] as unknown as IAutoMovieResolvedBones;
  (bones as unknown as { worldPosition: typeof at }[])[AutoMovieEngineBoneIndex.leftLowerLeg] = { worldPosition: at };
  assert.deepEqual(preparePin("leftLowerLeg").target(bones), { bone: "leftLowerLeg", goal: at });
});
