import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AD } from "./AD";

test("reads the primal, lifts constants and adds componentwise", (): void => {
  assert.equal(AD.value([7, 1, 2, 3, 4, 5]), 7);
  assert.deepEqual(AD.constant(-3), [-3, 0, 0, 0, 0, 0]);
  const a: [number, number, number, number, number, number] = [1, 2, 3, 4, 5, 6];
  const b: [number, number, number, number, number, number] = [10, 20, 30, 40, 50, 60];
  assert.deepEqual(AD.add(a, b), [11, 22, 33, 44, 55, 66]);
  assert.deepEqual(AD.subtract(b, a), [9, 18, 27, 36, 45, 54]);
  assert.deepEqual(AD.subtract(AD.add(a, b), b), a);
});

test("returns a fresh jet from every operation", (): void => {
  const a: [number, number, number, number, number, number] = [2, 1, 0, 0, 0, 0];
  assert.notEqual(AD.add(a, AD.constant(0)), a);
  assert.notEqual(AD.multiply(a, AD.constant(1)), a);
});
