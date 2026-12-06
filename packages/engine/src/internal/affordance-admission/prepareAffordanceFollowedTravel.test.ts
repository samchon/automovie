import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAffordanceFollowedTravel } from "./prepareAffordanceFollowedTravel";

describe("prepareAffordanceFollowedTravel", (): void => {
  test("prepares the ratio map", (): void => {
    assert.equal(prepareAffordanceFollowedTravel({ type: "ratio", id: "l", ratio: 0.5 })(3), 1.5);
  });

  test("prepares a table map that is independent of later table edits", (): void => {
    const rows = [{ leader: 0, follower: 0 }, { leader: 1, follower: 4 }, { leader: 2, follower: 6 }];
    const read = prepareAffordanceFollowedTravel({ type: "table", id: "l", table: rows });
    rows[1]!.follower = 100;
    assert.equal(read(0.5), 2);
    assert.equal(read(1.5), 5);
    assert.equal(read(-1), 0);
    assert.equal(read(3), 6);
  });
});
