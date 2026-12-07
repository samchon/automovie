import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { solidMeshConstraintsTurnKey } from "./solidMeshConstraintsTurnKey";

describe("solidMeshConstraintsTurnKey", () => {
  test("preserves the cover turn when reversing an edge", () => {
    assert.equal(solidMeshConstraintsTurnKey(4, 9, 1), "4/9/1");
    assert.equal(solidMeshConstraintsTurnKey(9, 4, -1), "4/9/1");
  });

  test("names a loop edge by its positive turn", () => {
    assert.equal(solidMeshConstraintsTurnKey(5, 5, -2), "5/5/2");
    assert.equal(solidMeshConstraintsTurnKey(5, 5, 2), "5/5/2");
  });
});
