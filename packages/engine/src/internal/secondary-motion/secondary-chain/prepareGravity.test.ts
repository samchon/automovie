import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import type { IKnot } from "./IKnot";
import { prepareGravity } from "./prepareGravity";

describe("prepareGravity", () => {
  const frame = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
  const knots: IKnot[] = [
    { time: 0, anchor: frame, centre: { translation: { x: 0, y: 0, z: 0 }, inverse: { x: 0, y: 0, z: 0, w: 1 } } },
    { time: 1, anchor: frame, centre: { translation: { x: 5, y: 0, z: 0 }, inverse: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } } },
  ];

  test("expresses world down in each knot's centre axes", () => {
    const pull = prepareGravity(knots, 9.8);
    assert.ok(vclose(pull(0), { x: 0, y: -9.8, z: 0 }, 0));
    // A quarter turn about +X takes −Y to −Z.
    assert.ok(vclose(pull(1), { x: 0, y: 0, z: -9.8 }, 1e-14));
  });

  test("pulls nothing without gravity", () => {
    assert.deepEqual(prepareGravity(knots, 0)(1), { x: 0, y: 0, z: 0 });
  });
});
