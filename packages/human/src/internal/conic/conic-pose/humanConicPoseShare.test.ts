import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicPoseShare } from "./humanConicPoseShare";

describe("humanConicPoseShare", () => {
  test("reads a straight joint's share as the limit 1 of a vanishing angle", () => {
    assert.equal(humanConicPoseShare(0), 1);
    assert.ok(Math.abs(humanConicPoseShare(1e-4) - 1) < 1e-6);
  });

  test("lengthens the set-back over the half as the turn sharpens", () => {
    const shares: number[] = [0.2, 0.6, 1, 1.5, 2.2].map(humanConicPoseShare);
    assert.ok(shares.every((share: number, k: number): boolean => share > 1 && (k === 0 || share > shares[k - 1]!)));
  });
});
