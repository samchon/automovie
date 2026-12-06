import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareBallisticSpin } from "./prepareBallisticSpin";

describe("prepareBallisticSpin", (): void => {
  test("halves the spin every half-life", (): void => {
    const spin = prepareBallisticSpin({ x: 8, y: -4, z: 0 }, 2);
    assert.deepEqual(spin(0), { x: 8, y: -4, z: 0 });
    assert.deepEqual(spin(2), { x: 4, y: -2, z: 0 });
    assert.deepEqual(spin(6), { x: 1, y: -0.5, z: 0 });
  });

  test("keeps the spin without decay, in a fresh object", (): void => {
    const angular = { x: 1, y: 2, z: 3 };
    const spin = prepareBallisticSpin(angular, Infinity);
    assert.deepEqual(spin(100), angular);
    assert.notEqual(spin(100), angular);
  });
});
