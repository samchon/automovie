import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/makeMotionKeyFraction";
import { prepareMotionKeyBounds } from "./prepareMotionKeyBounds";

describe("prepareMotionKeyBounds", () => {
  const exact = (...values: bigint[]) => values.map((n) => makeMotionKeyFraction(n));

  test("encloses each axis's controls and the largest derivative control norm", () => {
    const bounds = prepareMotionKeyBounds(
      [exact(0n, 1n, 3n), exact(0n, 0n, 0n)],
      [exact(3n, 4n), exact(4n, 0n)],
    );
    assert.ok(bounds !== undefined);
    assert.deepEqual(bounds.hulls.map(({ range }) => range), [
      { low: 0, high: 3 },
      { low: 0, high: 0 },
    ]);
    // The derivative controls are (3, 4) and (4, 0), with norms 5 and 4.
    assert.equal(bounds.speedBound, 5);
    assert.ok(Object.isFrozen(bounds.hulls[0]!.range));
  });

  test("rounds an unrepresentable control outward", () => {
    const third = makeMotionKeyFraction(1n, 3n);
    const bounds = prepareMotionKeyBounds([[third]], [[third]]);
    assert.ok(bounds !== undefined);
    const { low, high } = bounds.hulls[0]!.range;
    assert.ok(low < high);
    assert.ok(low === 1 / 3 || high === 1 / 3);
    assert.ok(bounds.speedBound >= 1 / 3);
  });

  test("refuses bounds that round outside binary64", () => {
    const huge = makeMotionKeyFraction(2n ** 1024n);
    assert.equal(prepareMotionKeyBounds([[huge]], [exact(0n)]), undefined);
    assert.equal(prepareMotionKeyBounds([exact(0n)], [[huge]]), undefined);
  });
});
