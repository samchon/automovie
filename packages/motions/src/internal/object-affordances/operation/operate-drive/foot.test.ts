import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { foot } from "./foot";

describe("foot", () => {
  test("keeps the point's own height on a vertical hinge given by a point", () => {
    assert.deepEqual(foot({ point: { x: 1, y: 0, z: 2 } }, { x: 5, y: 1.3, z: -1 }), {
      x: 1,
      y: 1.3,
      z: 2,
    });
  });

  test("projects the point on an axis line", () => {
    assert.deepEqual(
      foot({ point: { x: 0, y: 1, z: 0 }, axis: { x: 0, y: 0, z: 1 } }, { x: 3, y: 4, z: 2 }),
      { x: 0, y: 1, z: 2 },
    );
  });
});
