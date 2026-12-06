import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanFitGoalsDirections } from "./humanFitGoalsDirections";

describe("humanFitGoalsDirections", () => {
  const point = { x: 0, y: 1, z: 0 };

  test("holds all three world axes when none are named", () => {
    assert.deepEqual(humanFitGoalsDirections({ point }), [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ]);
  });

  test("normalizes a named direction and keeps named axes in order", () => {
    assert.deepEqual(
      humanFitGoalsDirections({
        point,
        axes: [{ type: "axis", axis: "z" }, { type: "direction", direction: { x: 3, y: 0, z: -4 } }],
      }),
      [{ x: 0, y: 0, z: 1 }, { x: 0.6, y: 0, z: -0.8 }],
    );
  });

  test("refuses a zero direction", () => {
    assert.throws(() => humanFitGoalsDirections({ point, axes: [{ type: "direction", direction: { x: 0, y: 0, z: 0 } }] }));
  });
});
