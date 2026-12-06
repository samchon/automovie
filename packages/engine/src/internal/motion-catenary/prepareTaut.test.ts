import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareTaut } from "./prepareTaut";

describe("prepareTaut", () => {
  const from = { x: 0, y: 2, z: 0 };
  const to = { x: 3, y: -2, z: 0 };
  const curve = prepareTaut(from, to, { x: 3, y: -4, z: 0 }, 5);

  test("runs straight along the chord with infinite parameter", () => {
    assert.equal(curve.taut, true);
    assert.equal(curve.parameter, Infinity);
    assert.ok(vclose(curve.point(2), { x: 1.2, y: 0.4, z: 0 }, 1e-15));
    assert.deepEqual(curve.tangent(0), { x: 0.6, y: -0.8, z: 0 });
  });

  test("clamps reads past the ends and takes the lower endpoint as lowest", () => {
    assert.deepEqual(curve.point(-1), from);
    assert.deepEqual(curve.point(6), to);
    assert.deepEqual(curve.lowest, to);
    assert.deepEqual(prepareTaut(to, from, { x: -3, y: 4, z: 0 }, 5).lowest, to);
  });
});
