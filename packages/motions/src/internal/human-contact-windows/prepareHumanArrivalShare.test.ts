import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanArrivalShare } from "./prepareHumanArrivalShare";

describe("prepareHumanArrivalShare", () => {
  const share: (t: number) => number = prepareHumanArrivalShare({ start: 2, end: 4 });

  test("holds none of the arrival before the grip and all of it after", () => {
    assert.deepEqual([0, 2, 4, 9].map(share), [0, 0, 1, 1]);
  });

  test("eases through half the arrival at the grip's middle", () => {
    assert.equal(share(3), 0.5);
  });

  test("starts and ends the arrival at rest and rises between", () => {
    const h: number = 1e-4;
    assert.ok(share(2 + h) < 1e-9);
    assert.ok(1 - share(4 - h) < 1e-9);
    assert.ok(share(2.5) < share(3) && share(3) < share(3.5));
  });
});
