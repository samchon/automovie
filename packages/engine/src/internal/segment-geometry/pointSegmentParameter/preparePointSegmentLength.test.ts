import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePointSegmentLength } from "./preparePointSegmentLength";

describe("preparePointSegmentLength", () => {
  test("is the distance to the nearest point of the segment", () => {
    const read = preparePointSegmentLength({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
    assert.deepEqual([read({ x: 3, y: 4, z: 5 }), read({ x: 0, y: 5, z: -12 })], [5, 13]);
  });
});
