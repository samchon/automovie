import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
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
    const dirs = humanFitGoalsDirections({
      point,
      axes: [{ type: "axis", axis: "z" }, { type: "direction", direction: { x: 3, y: 0, z: -4 } }],
    });
    assert.equal(dirs.length, 2);
    assert.deepEqual(dirs[0], { x: 0, y: 0, z: 1 });
    assert.ok(vclose(dirs[1]!, { x: 0.6, y: 0, z: -0.8 }, 1e-12));
  });

  test("refuses a zero direction", () => {
    assert.throws(() => humanFitGoalsDirections({ point, axes: [{ type: "direction", direction: { x: 0, y: 0, z: 0 } }] }));
  });
});
