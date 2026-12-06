import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { QuadraticData } from "./QuadraticData";
import { createQuadraticDirection } from "./createQuadraticDirection";

describe("createQuadraticDirection", () => {
  test("zeroes a primal of n entries and two cone vectors of m", () => {
    const direction = createQuadraticDirection({ n: 3, m: 2 } as QuadraticData);
    assert.deepEqual(Array.from(direction.x), [0, 0, 0]);
    assert.deepEqual(Array.from(direction.s), [0, 0]);
    assert.deepEqual(Array.from(direction.z), [0, 0]);
    assert.equal(direction.tau, 0);
    assert.equal(direction.kappa, 0);
    assert.notEqual(direction.s, direction.z);
  });
});
