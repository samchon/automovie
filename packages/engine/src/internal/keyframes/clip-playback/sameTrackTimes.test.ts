import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sameTrackTimes } from "./sameTrackTimes";

describe("sameTrackTimes", () => {
  test("compares lengths, then every time with signed zero told apart", () => {
    assert.equal(sameTrackTimes([0, 1, 2], [0, 1, 2]), true);
    assert.equal(sameTrackTimes([], []), true);
    assert.equal(sameTrackTimes([0, 1], [0, 1, 2]), false);
    assert.equal(sameTrackTimes([0, 1, 2], [0, 1, 3]), false);
    assert.equal(sameTrackTimes([-0, 1], [0, 1]), false);
  });
});
