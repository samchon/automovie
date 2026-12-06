import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createHumanArmExcess } from "./createHumanArmExcess";
import { noteHumanArmExcess } from "./noteHumanArmExcess";
import { readHumanArmExcessBucket } from "./readHumanArmExcessBucket";

describe("createHumanArmExcess", () => {
  test("holds a bucket for each segment of both arms and one for their crossing", () => {
    assert.equal(createHumanArmExcess().values.length, 2 * 3 + 1);
  });

  test("notes nothing yet, so the first note in any bucket is kept as it is", () => {
    const excess = createHumanArmExcess();
    for (let at: number = 0; at < excess.values.length; ++at)
      assert.equal(noteHumanArmExcess(excess.values[at]!, -1e300), -1e300);
  });

  test("gives each call its own buckets", () => {
    const first = createHumanArmExcess();
    first.values[readHumanArmExcessBucket(1, "hand")] = 2;
    assert.equal(createHumanArmExcess().values[readHumanArmExcessBucket(1, "hand")], -Infinity);
  });
});
