import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

describe("AutoMovieArchetypeArmour.bone", (): void => {
  test("maps each armour kind to the body segment it covers, defaulting limbs to the left", (): void => {
    const cases: readonly [AutoMovieArchetypeArmour.Kind, "left" | "right" | undefined, string][] = [
      ["openHelmet", undefined, "head"],
      ["closedHelmet", undefined, "head"],
      ["brimmedHelmet", undefined, "head"],
      ["cuirass", undefined, "chest"],
      ["mail", undefined, "chest"],
      ["gauntlet", undefined, "leftHand"],
      ["gauntlet", "right", "rightHand"],
      ["vambrace", undefined, "leftLowerArm"],
      ["vambrace", "right", "rightLowerArm"],
      ["greave", undefined, "leftLowerLeg"],
      ["greave", "right", "rightLowerLeg"],
    ];
    for (const [kind, side, expected] of cases)
      assert.equal(AutoMovieArchetypeArmour.bone(kind, side), expected, `${kind} ${side ?? "default"}`);
  });
});
