import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { offsetInteractionMeshPoint } from "./offsetInteractionMeshPoint";

describe("offsetInteractionMeshPoint", () => {
  test("reads an authored offset as x, y and z", () => {
    assert.deepEqual(offsetInteractionMeshPoint({ a: 0, b: 1, offset: { x: 0.1, y: -0.2, z: 0.3 } }), [0.1, -0.2, 0.3]);
  });

  test("makes the contact coincident when no offset is authored", () => {
    assert.deepEqual(offsetInteractionMeshPoint({ a: 2, b: 5 }), [0, 0, 0]);
  });
});
