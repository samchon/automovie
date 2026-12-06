import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePointSegmentSquaredLength } from "./preparePointSegmentSquaredLength";

describe("preparePointSegmentSquaredLength", () => {
  test("is the squared distance to the nearest point of the segment", () => {
    const read = preparePointSegmentSquaredLength({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
    assert.deepEqual([read({ x: 3, y: 4, z: 5 }), read({ x: 0, y: 5, z: -12 })], [25, 169]);
  });
});
