import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { radius } from "./radius";

describe("radius", () => {
  test("measures a vertical hinge given by a point horizontally", () => {
    assert.equal(radius({ point: { x: 1, y: 0, z: 1 } }, { x: 4, y: 7, z: 5 }), 5);
  });

  test("measures the distance to an axis line's foot", () => {
    // A hinge along +x through the origin: the radius is the y-z distance.
    assert.equal(
      radius({ point: { x: 0, y: 0, z: 0 }, axis: { x: 1, y: 0, z: 0 } }, { x: 9, y: 3, z: 4 }),
      5,
    );
  });
});
