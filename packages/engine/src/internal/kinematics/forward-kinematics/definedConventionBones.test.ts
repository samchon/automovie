import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { definedConventionBones } from "./definedConventionBones";

describe("definedConventionBones", () => {
  test("lists the bones with a defined entry in key order and skips undefined ones", () => {
    assert.deepEqual(
      definedConventionBones({ spine: 1, head: undefined, hips: 0 }),
      ["spine", "hips"],
    );
  });

  test("keeps falsy defined entries", () => {
    assert.deepEqual(definedConventionBones({ jaw: 0, neck: null }), ["jaw", "neck"]);
  });
});
