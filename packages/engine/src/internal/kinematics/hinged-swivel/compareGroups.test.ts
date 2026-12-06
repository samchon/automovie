import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compareGroups } from "./compareGroups";

describe("compareGroups", () => {
  test("orders by bound, then by first step", () => {
    const groups = [
      { first: 5, last: 9, bound: 2 },
      { first: 1, last: 3, bound: 2 },
      { first: 0, last: 4, bound: 1 },
    ];
    assert.deepEqual([...groups].sort(compareGroups).map(({ first }) => first), [0, 1, 5]);
    assert.equal(compareGroups(groups[0]!, groups[0]!), 0);
  });
});
