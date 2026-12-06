import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePolynomial } from "./preparePolynomial";

describe("preparePolynomial", () => {
  test("evaluates a vector polynomial by Horner's rule per component", () => {
    const read = preparePolynomial([
      { x: 1, y: 0, z: -2 },
      { x: 2, y: 1, z: 0 },
      { x: 0, y: 3, z: 1 },
    ]);
    assert.deepEqual(read(0), { x: 1, y: 0, z: -2 });
    assert.deepEqual(read(2), { x: 5, y: 14, z: 2 });
    assert.deepEqual(read(-1), { x: -1, y: 2, z: -1 });
  });

  test("returns a fresh vector even for a constant", () => {
    const leading = { x: 4, y: 5, z: 6 };
    const read = preparePolynomial([leading]);
    const value = read(3);
    assert.deepEqual(value, leading);
    assert.notEqual(value, leading);
  });
});
