import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareFootwearTime } from "./prepareFootwearTime";

test("retimes approach, insertion and recovery at their own speeds", (): void => {
  const natural = { opening: 2, clear: 6, end: 8 };
  const authored = { opening: 3, clear: 5, end: 9 };
  const place = prepareFootwearTime(natural, authored);
  const read = prepareFootwearTime(authored, natural);

  for (const [from, to] of [
    [0, 0], [1, 1.5], [2, 3], [4, 4], [6, 5], [7, 7], [8, 9],
  ] as const) {
    assert.equal(place(from), to);
    assert.equal(read(to), from);
  }
  assert.equal(place(10), 9);
  assert.equal(read(11), 8);
});
