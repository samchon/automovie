import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readFollowedTable } from "./readFollowedTable";

const table = [
  { leader: 0, follower: 0 },
  { leader: 1, follower: 10 },
  { leader: 3, follower: 0 },
];

describe("readFollowedTable", (): void => {
  test("clamps outside the table and returns exact rows", (): void => {
    assert.equal(readFollowedTable(table, -5), 0);
    assert.equal(readFollowedTable(table, 9), 0);
    assert.equal(readFollowedTable(table, 1), 10);
  });

  test("interpolates linearly inside the bracketing segment", (): void => {
    assert.equal(readFollowedTable(table, 0.5), 5);
    assert.equal(readFollowedTable(table, 2), 5);
  });

  test("uses prepared segments when given", (): void => {
    assert.equal(readFollowedTable(table, 2, [() => -1, (leader) => leader * 100]), 200);
  });
});
