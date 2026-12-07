import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieHumanLimb } from "@automovie/interface";

import { mirrorHumanLimb } from "./mirrorHumanLimb";

describe("mirrorHumanLimb", () => {
  test("takes each limb to its other side's, keeping arm and leg", () => {
    const table: readonly (readonly [AutoMovieHumanLimb, AutoMovieHumanLimb])[] = [
      ["leftArm", "rightArm"],
      ["rightArm", "leftArm"],
      ["leftLeg", "rightLeg"],
      ["rightLeg", "leftLeg"],
    ];
    for (const [limb, mirrored] of table) {
      assert.equal(mirrorHumanLimb(limb), mirrored);
      assert.equal(mirrorHumanLimb(mirrorHumanLimb(limb)), limb);
    }
  });
});
