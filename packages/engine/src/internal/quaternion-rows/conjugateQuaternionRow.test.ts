import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { conjugateQuaternionRow } from "./conjugateQuaternionRow";

describe("conjugateQuaternionRow", () => {
  test("negates the vector part and keeps the scalar part", () => {
    const out: number[] = [5, 5, 5, 5, 5];
    conjugateQuaternionRow([9, 1, -2, 3, 4], 1, out, 1);
    assert.deepEqual(out, [5, -1, 2, -3, 4]);
  });

  test("writes negative zeros for the identity's vector part", () => {
    const out: Float64Array = new Float64Array(4);
    conjugateQuaternionRow([0, 0, 0, 1], 0, out, 0);
    assert.ok(Object.is(out[0], -0));
    assert.ok(Object.is(out[1], -0));
    assert.ok(Object.is(out[2], -0));
    assert.equal(out[3], 1);
  });

  test("conjugates in place when the input and output rows coincide", () => {
    const q: number[] = [1, 2, 3, 4];
    conjugateQuaternionRow(q, 0, q, 0);
    assert.deepEqual(q, [-1, -2, -3, 4]);
  });
});
