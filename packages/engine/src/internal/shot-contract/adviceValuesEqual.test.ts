import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { adviceValuesEqual } from "./adviceValuesEqual";

describe("adviceValuesEqual", (): void => {
  test("ignores key order at every depth", (): void => {
    assert.equal(adviceValuesEqual({ a: 1, b: { c: [1, { d: 2, e: 3 }] } }, { b: { c: [1, { e: 3, d: 2 }] }, a: 1 }), true);
  });

  test("keeps array order and length", (): void => {
    assert.equal(adviceValuesEqual([1, 2], [2, 1]), false);
    assert.equal(adviceValuesEqual([1], [1, 1]), false);
  });

  test("distinguishes values, missing members and kinds", (): void => {
    assert.equal(adviceValuesEqual({ a: 1 }, { a: 2 }), false);
    assert.equal(adviceValuesEqual({ a: 1 }, { a: 1, b: 0 }), false);
    assert.equal(adviceValuesEqual({ a: 1, b: 0 }, { a: 1, c: 0 }), false);
    assert.equal(adviceValuesEqual([], {}), false);
    assert.equal(adviceValuesEqual(null, {}), false);
    assert.equal(adviceValuesEqual("1", 1), false);
  });

  test("an undefined member equals an absent one, as in the serialized artifact", (): void => {
    assert.equal(adviceValuesEqual({ a: 1, b: undefined }, { a: 1 }), true);
    assert.equal(adviceValuesEqual({ a: 1 }, { b: undefined, a: 1 }), true);
  });

  test("equal primitives and signed zeros are equal", (): void => {
    assert.equal(adviceValuesEqual(0, -0), true);
    assert.equal(adviceValuesEqual("x", "x"), true);
    assert.equal(adviceValuesEqual(null, null), true);
  });
});
