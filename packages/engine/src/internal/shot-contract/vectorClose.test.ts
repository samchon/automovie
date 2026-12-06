import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vectorClose } from "./vectorClose";

describe("vectorClose", (): void => {
  test("admits each component within 1e-9, inclusive", (): void => {
    assert.equal(vectorClose({ x: 0, y: 2, z: 3 }, { x: 1e-9, y: 2 - 5e-10, z: 3 }), true);
  });

  test("refuses any one component beyond the tolerance", (): void => {
    assert.equal(vectorClose({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2e-9 }), false);
    assert.equal(vectorClose({ x: 0, y: 0, z: 0 }, { x: -2e-9, y: 0, z: 0 }), false);
  });
});
