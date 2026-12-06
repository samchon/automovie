import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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
