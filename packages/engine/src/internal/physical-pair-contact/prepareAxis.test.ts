import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAxis } from "./prepareAxis";

const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("prepareAxis", () => {
  it("reads a sphere's centre twice", () => {
    const centre = { x: 1, y: 2, z: 3 };
    const read = prepareAxis({ kind: "sphere", id: "s", material: "solid", radius: 1, transform: ORIGIN });
    assert.deepEqual(read({ centre, rotation: ORIGIN.rotation }), [centre, centre]);
  });

  it("reads a turned capsule's axis ends along its local Y", () => {
    // A quarter turn about Z maps local Y onto -X, so half length 2 puts the
    // ends at the centre ∓ (-2, 0, 0).
    const read = prepareAxis({ kind: "capsule", id: "c", material: "solid", radius: 1, halfLength: 2, transform: ORIGIN });
    const [low, high] = read({
      centre: { x: 1, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    });
    for (const [actual, expected] of [[low.x, 3], [low.y, 0], [high.x, -1], [high.y, 0]] as const)
      assert.ok(Math.abs(actual - expected) <= 1e-14, `${actual} vs ${expected}`);
  });
});
