import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalBalanceWithBlock } from "./physicalBalanceWithBlock";

describe("physicalBalanceWithBlock", () => {
  const zero = (): number[][] =>
    Array.from({ length: 4 }, (): number[] => [0, 0, 0, 0]);

  test("adds the block at its row and column and nowhere else", () => {
    const linear: number[] = [1, 2, 3, 4];
    const out = physicalBalanceWithBlock({ quadratic: zero(), linear }, 2, 0, [
      [1, 2],
      [3, 4],
    ]);
    assert.deepEqual(out.quadratic, [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [1, 2, 0, 0],
      [3, 4, 0, 0],
    ]);
    assert.equal(out.linear, linear);
  });

  test("leaves the input's matrix unchanged", () => {
    const quadratic: number[][] = zero();
    physicalBalanceWithBlock({ quadratic, linear: [0, 0, 0, 0] }, 0, 0, [
      [5, 0],
      [0, 5],
    ]);
    assert.deepEqual(quadratic, zero());
  });
});
