import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { affordanceFollowedTravel } from "./affordanceFollowedTravel";

describe("affordanceFollowedTravel", (): void => {
  test("scales by a ratio or reads the table", (): void => {
    assert.equal(affordanceFollowedTravel({ type: "ratio", id: "l", ratio: -2 }, 1.5), -3);
    const table = { type: "table" as const, id: "l", table: [{ leader: 0, follower: 1 }, { leader: 2, follower: 5 }] };
    assert.equal(affordanceFollowedTravel(table, 1), 3);
    assert.equal(affordanceFollowedTravel(table, 4), 5);
  });
});
