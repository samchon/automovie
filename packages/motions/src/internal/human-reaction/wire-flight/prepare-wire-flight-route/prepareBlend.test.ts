import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareBlend } from "./prepareBlend";

test("reads the first point at its knot, the second at its own and the midpoint between", () => {
  const blend = prepareBlend(1, 3);
  const a = { x: 0, y: 2, z: -4 };
  const b = { x: 4, y: 6, z: 0 };
  assert.deepEqual(blend(a, b, 1), a);
  assert.deepEqual(blend(a, b, 3), b);
  assert.deepEqual(blend(a, b, 2), { x: 2, y: 4, z: -2 });
});

test("extends the line linearly outside its knots", () => {
  const blend = prepareBlend(0, 2);
  assert.deepEqual(blend({ x: 0, y: 0, z: 0 }, { x: 2, y: -2, z: 1 }, 4), { x: 4, y: -4, z: 2 });
});
