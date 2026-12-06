import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { knot } from "./knot";

test("takes the square root of the chord, the centripetal interval", () => {
  assert.equal(knot({ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 4 }), Math.sqrt(5));
  assert.equal(knot({ x: 1, y: -2, z: 0 }, { x: 1, y: 7, z: 0 }), 3);
});

test("gives no interval between coincident points", () => {
  assert.equal(knot({ x: 2, y: 2, z: 2 }, { x: 2, y: 2, z: 2 }), 0);
});
