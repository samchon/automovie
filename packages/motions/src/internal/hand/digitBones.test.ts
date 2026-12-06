import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { digitBones } from "./digitBones";

test("lists each digit's chain proximal to distal, the thumb last", () => {
  const left = digitBones("left");
  assert.equal(left.length, 15);
  assert.deepEqual(left.slice(0, 3), ["leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal"]);
  assert.deepEqual(left.slice(-3), ["leftThumbMetacarpal", "leftThumbProximal", "leftThumbDistal"]);
  // Every bone belongs to the side, and none repeats.
  assert.ok(digitBones("right").every((bone) => bone.startsWith("right")));
  assert.equal(new Set(left).size, 15);
});
