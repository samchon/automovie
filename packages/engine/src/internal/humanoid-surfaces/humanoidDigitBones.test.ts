import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanoidDigitBones } from "./humanoidDigitBones";

describe("humanoidDigitBones", (): void => {
  test("names a thumb's metacarpal, proximal and distal phalanges", (): void => {
    assert.deepEqual(humanoidDigitBones("leftThumb"), ["leftThumbMetacarpal", "leftThumbProximal", "leftThumbDistal"]);
  });

  test("names a finger's proximal, intermediate and distal phalanges", (): void => {
    assert.deepEqual(humanoidDigitBones("rightIndex"), [
      "rightIndexProximal",
      "rightIndexIntermediate",
      "rightIndexDistal",
    ]);
  });
});
