import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareClosestPointOnSegmentXZ } from "./prepareClosestPointOnSegmentXZ";

describe("prepareClosestPointOnSegmentXZ", () => {
  test("projects in plan and returns the point at height zero", () => {
    const nearest = prepareClosestPointOnSegmentXZ({ x: 0, z: 0 }, { x: 10, z: 0 });
    assert.deepEqual(nearest({ x: 3, z: 7 }), { x: 3, y: 0, z: 0 });
    assert.deepEqual(nearest({ x: -4, z: 1 }), { x: 0, y: 0, z: 0 });
    assert.deepEqual(nearest({ x: 12, z: -1 }), { x: 10, y: 0, z: 0 });
  });
});
