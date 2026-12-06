import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tolerantEqual } from "./tolerantEqual";

describe("tolerantEqual", (): void => {
  test("compares numbers within the absolute tolerance, inclusive", (): void => {
    assert.equal(tolerantEqual(1, 1.25, 0.25), true);
    assert.equal(tolerantEqual(1, 1.5, 0.25), false);
  });

  test("reads a quaternion and its negation as the same rotation", (): void => {
    const q = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const negated = { x: -0, y: -Math.SQRT1_2, z: -0, w: -Math.SQRT1_2 };
    assert.equal(tolerantEqual(q, negated, 1e-12), true);
    // A 90-degree turn about y against the identity: |dot| = cos 45 degrees.
    assert.equal(tolerantEqual(q, { x: 0, y: 0, z: 0, w: 1 }, 1e-6), false);
  });

  test("compares a zero quaternion component by component", (): void => {
    const zero = { x: 0, y: 0, z: 0, w: 0 };
    assert.equal(tolerantEqual(zero, { x: 0.001, y: 0, z: 0, w: 0 }, 0.01), true);
    assert.equal(tolerantEqual(zero, { x: 0, y: 0, z: 0, w: 1 }, 0.01), false);
  });

  test("compares arrays by length and element", (): void => {
    assert.equal(tolerantEqual([1, 2], [1.01, 2], 0.05), true);
    assert.equal(tolerantEqual([1, 2], [1, 2, 3], 0.05), false);
  });

  test("compares records over the union of their keys", (): void => {
    assert.equal(tolerantEqual({ a: 1, b: undefined }, { a: 1.001 }, 0.01), true);
    assert.equal(tolerantEqual({ a: 1 }, { a: 1, b: 2 }, 0.01), false);
    assert.equal(tolerantEqual({ a: "x" }, { a: "y" }, 1), false);
  });

  test("refuses null, undefined and mixed kinds against a value", (): void => {
    assert.equal(tolerantEqual(null, 0, 1), false);
    assert.equal(tolerantEqual(undefined, {}, 1), false);
    assert.equal(tolerantEqual("1", 1, 1), false);
    assert.equal(tolerantEqual(null, null, 0), true);
  });
});
