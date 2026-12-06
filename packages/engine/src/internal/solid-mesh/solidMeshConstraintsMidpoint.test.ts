import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshConstraintsMidpoint } from "./solidMeshConstraintsMidpoint";

describe("solidMeshConstraintsMidpoint", () => {
  test("halves before adding, so extreme coordinates do not overflow", () => {
    assert.deepEqual(solidMeshConstraintsMidpoint([1.7e308, 0], [1.7e308, 4]), [1.7e308, 2]);
    assert.deepEqual(solidMeshConstraintsMidpoint([-1.7e308, 0], [1.7e308, 0]), [0, 0]);
  });

  test("keeps an equal coordinate exactly", () => {
    assert.deepEqual(solidMeshConstraintsMidpoint([0.1, 0.3], [0.1, 0.5]), [0.1, 0.4]);
  });
});
