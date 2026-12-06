import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshConstraintsPairKey } from "./solidMeshConstraintsPairKey";

describe("solidMeshConstraintsPairKey", () => {
  test("names an unordered pair by its lower index first", () => {
    assert.equal(solidMeshConstraintsPairKey(9, 4), "4/9");
    assert.equal(solidMeshConstraintsPairKey(4, 9), "4/9");
  });
});
