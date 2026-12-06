import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softWearableWeightedBones } from "./softWearableWeightedBones";

test("lists each weighted bone once, in the order it first appears", () => {
  assert.deepEqual(
    softWearableWeightedBones([
      {
        particle: 0,
        maxDistance: 0,
        weights: [
          { bone: "chest", weight: 0.5 },
          { bone: "hips", weight: 0.5 },
        ],
      },
      {
        particle: 1,
        maxDistance: 0,
        weights: [
          { bone: "hips", weight: 0.25 },
          { bone: "leftUpperArm", weight: 0.75 },
        ],
      },
    ]),
    ["chest", "hips", "leftUpperArm"],
  );
});

test("lists no bone for an unweighted skin", () => {
  assert.deepEqual(softWearableWeightedBones([]), []);
});
