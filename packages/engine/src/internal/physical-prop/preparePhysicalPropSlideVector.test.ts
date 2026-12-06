import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalPropSlideVector } from "./preparePhysicalPropSlideVector";

describe("preparePhysicalPropSlideVector", () => {
  test("reads three state values from the offset", () => {
    const values = [0, 1, 2, 3, 4, 5, 6];
    assert.deepEqual(preparePhysicalPropSlideVector(0)(values), { x: 0, y: 1, z: 2 });
    assert.deepEqual(preparePhysicalPropSlideVector(3)(values), { x: 3, y: 4, z: 5 });
  });
});
