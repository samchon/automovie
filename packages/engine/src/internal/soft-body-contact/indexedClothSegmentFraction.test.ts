import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexedClothSegmentFraction } from "./indexedClothSegmentFraction";

describe("indexedClothSegmentFraction", () => {
  const a = { x: 0, y: 0, z: 0 };
  const b = { x: 4, y: 0, z: 0 };

  test("reads the nearest point's fraction along the segment", () => {
    assert.equal(indexedClothSegmentFraction(a, b, { x: 1, y: 3, z: -2 }), 0.25);
  });

  test("clamps to the segment's ends", () => {
    assert.equal(indexedClothSegmentFraction(a, b, { x: -1, y: 0, z: 0 }), 0);
    assert.equal(indexedClothSegmentFraction(a, b, { x: 9, y: 0, z: 0 }), 1);
  });

  test("reads the start of a degenerate segment", () => {
    assert.equal(indexedClothSegmentFraction(a, a, { x: 1, y: 1, z: 1 }), 0);
  });
});
