import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { holdsEquineJump } from "./holdsEquineJump";

describe("holdsEquineJump", (): void => {
  const hold = { start: 4, duration: 0.5 };

  test("holds the clock for the flight alone when the approach keeps its strides", (): void => {
    assert.deepEqual(holdsEquineJump({ hold }), [hold]);
  });

  test("puts the approach's stride adjustment before the flight's hold", (): void => {
    const stretch = { start: 2, duration: -0.25, over: 1.5 };
    const holds = holdsEquineJump({ stretch, hold });
    assert.equal(holds.length, 2);
    assert.equal(holds[0], stretch);
    assert.equal(holds[1], hold);
  });
});
