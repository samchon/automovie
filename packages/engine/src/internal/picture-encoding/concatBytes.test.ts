import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { concatBytes } from "./concatBytes";

void test("joins the parts in order into a fresh array", () => {
  const first = new Uint8Array([1, 2]);
  const joined = concatBytes([first, new Uint8Array(0), new Uint8Array([3])]);
  assert.deepEqual([...joined], [1, 2, 3]);
  first[0] = 9;
  assert.equal(joined[0], 1);
  assert.equal(concatBytes([]).length, 0);
});
