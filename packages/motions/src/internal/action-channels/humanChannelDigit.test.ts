import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { humanChannelDigit } from "./humanChannelDigit";

test("names the digit of every finger and thumb bone, and none for another bone", () => {
  const cases: [AutoMovieHumanoidBone, AutoMovieHumanDigit | undefined][] = [
    ["leftThumbMetacarpal", "leftThumb"],
    ["leftThumbDistal", "leftThumb"],
    ["rightIndexIntermediate", "rightIndex"],
    ["leftMiddleProximal", "leftMiddle"],
    ["rightRingDistal", "rightRing"],
    ["leftLittleIntermediate", "leftLittle"],
    // A hand, an arm or a toe is no digit.
    ["leftHand", undefined],
    ["rightLowerArm", undefined],
    ["leftToes", undefined],
    ["spine", undefined],
  ];
  for (const [bone, digit] of cases)
    assert.equal(humanChannelDigit(bone), digit, bone);
});
