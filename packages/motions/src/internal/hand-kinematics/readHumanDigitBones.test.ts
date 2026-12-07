import assert from "node:assert/strict";
import { test } from "vitest";
import { readHumanDigitBones } from "./readHumanDigitBones";

test("names a finger's three phalanges and the thumb's metacarpal chain", () => {
  assert.deepEqual(readHumanDigitBones("left", "Index"), [
    "leftIndexProximal",
    "leftIndexIntermediate",
    "leftIndexDistal",
  ]);
  assert.deepEqual(readHumanDigitBones("right", "Thumb"), [
    "rightThumbMetacarpal",
    "rightThumbProximal",
    "rightThumbDistal",
  ]);
});
