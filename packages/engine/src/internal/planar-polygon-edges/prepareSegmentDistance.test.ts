import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSegmentDistance } from "./prepareSegmentDistance";

describe("prepareSegmentDistance", () => {
  test("measures to a single vertex", () => {
    assert.equal(prepareSegmentDistance([{ x: 0, y: 0 }])({ x: 3, y: 4 }), 5);
  });

  test("measures to the nearest point of a two-vertex segment", () => {
    const distance = prepareSegmentDistance([{ x: 0, y: 0 }, { x: 0, y: 2 }]);
    assert.equal(distance({ x: 3, y: 1 }), 3);
    assert.equal(distance({ x: 0, y: 1 }), 0);
    assert.equal(distance({ x: 0, y: 5 }), 3);
  });
});
