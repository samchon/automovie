import assert from "node:assert/strict";
import { test } from "vitest";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { on } from "./on";

test("holds only the bones of a settling side's arm and hand", () => {
  const settling = on({ sides: { left: true }, joints: {} });
  const bones: readonly AutoMovieHumanoidBone[] = [
    "leftUpperArm",
    "leftIndexDistal",
    "rightHand",
    "neck",
    "leftUpperLeg",
  ];
  assert.deepEqual(
    bones.map((bone: AutoMovieHumanoidBone): boolean => settling(bone)),
    [true, true, false, false, false],
  );
  assert.equal(on({ sides: {}, joints: {} })("leftHand"), false);
});
