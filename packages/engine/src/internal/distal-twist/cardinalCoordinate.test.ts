import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { cardinalCoordinate } from "./cardinalCoordinate";

describe("cardinalCoordinate", () => {
  test("names the coordinate of each signed cardinal axis", () => {
    assert.equal(cardinalCoordinate({ x: -1, y: 0, z: 0 }), 0);
    assert.equal(cardinalCoordinate({ x: 0, y: 1, z: 0 }), 1);
    assert.equal(cardinalCoordinate({ x: 0, y: 0, z: -1 }), 2);
  });

  test("declines an oblique or unnormalized axis", () => {
    assert.equal(cardinalCoordinate({ x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 }), -1);
    assert.equal(cardinalCoordinate({ x: 2, y: 0, z: 0 }), -1);
    assert.equal(cardinalCoordinate({ x: 1, y: 1e-17, z: 0 }), -1);
  });
});
