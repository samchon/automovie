import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { boneArmourArchetype } from "./boneArmourArchetype";

describe("boneArmourArchetype", (): void => {
  const rows: readonly [
    AutoMovieArchetypeArmour.Kind,
    "left" | "right" | undefined,
    AutoMovieHumanoidBone,
  ][] = [
    ["openHelmet", undefined, "head"],
    ["closedHelmet", "right", "head"],
    ["brimmedHelmet", "left", "head"],
    ["cuirass", undefined, "chest"],
    ["mail", "right", "chest"],
    ["gauntlet", undefined, "leftHand"],
    ["gauntlet", "right", "rightHand"],
    ["vambrace", "left", "leftLowerArm"],
    ["vambrace", "right", "rightLowerArm"],
    ["greave", undefined, "leftLowerLeg"],
    ["greave", "right", "rightLowerLeg"],
  ];
  for (const [kind, side, bone] of rows)
    test(`covers ${bone} with a ${side ?? "default"} ${kind}`, (): void => {
      assert.equal(boneArmourArchetype(kind, side), bone);
    });
});
