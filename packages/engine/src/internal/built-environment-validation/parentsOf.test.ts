import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { parentsOf } from "./parentsOf";

void test("maps each id to its parent, keeping the first record of a repeated id", (): void => {
  const parents = parentsOf([
    { id: "a", parent: null }, { id: "b", parent: "a" }, { id: "a", parent: "b" },
  ]);
  assert.deepEqual([...parents], [["a", null], ["b", "a"]]);
});
