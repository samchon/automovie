import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_ARM_EXCESS_CROSSING } from "./HUMAN_ARM_EXCESS_CROSSING";
import { readHumanArmExcessBucket } from "./readHumanArmExcessBucket";

describe("readHumanArmExcessBucket", () => {
  test("gives each arm's segments distinct buckets, none the crossing's", () => {
    const buckets: number[] = [0, 1].flatMap((a: number): number[] =>
      (["upper", "lower", "hand"] as const).map((owner) => readHumanArmExcessBucket(a, owner)),
    );
    assert.deepEqual(buckets, [0, 1, 2, 3, 4, 5]);
    assert.ok(!buckets.includes(HUMAN_ARM_EXCESS_CROSSING));
  });
});
