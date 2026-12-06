import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareSlack } from "./prepareSlack";

describe("prepareSlack", () => {
  test("lays y = cosh x between x = 1 and x = 2", () => {
    const from = { x: 0, y: 0, z: 0 };
    const delta = { x: 1, y: Math.cosh(2) - Math.cosh(1), z: 0 };
    const length: number = Math.sinh(2) - Math.sinh(1);
    const curve = prepareSlack(from, delta, delta, 1, Math.hypot(1, delta.y), length);
    assert.ok(curve !== null);
    assert.ok(nclose(curve.parameter, 1, 1e-12));
    const arc: number = Math.sinh(1.5) - Math.sinh(1);
    assert.ok(vclose(curve.point(arc), { x: 0.5, y: Math.cosh(1.5) - Math.cosh(1), z: 0 }, 1e-12));
    // The slope of cosh at 1.5 is sinh 1.5, so the unit tangent is (1, sinh 1.5)/cosh 1.5.
    assert.ok(vclose(curve.tangent(arc), { x: 1 / Math.cosh(1.5), y: Math.tanh(1.5), z: 0 }, 1e-12));
  });

  test("hangs a level span symmetrically with its vertex at mid-span", () => {
    const length: number = 2 * Math.sinh(1);
    const curve = prepareSlack({ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, 2, 2, length);
    assert.ok(curve !== null);
    assert.ok(vclose(curve.lowest, { x: 0, y: 1 - Math.cosh(1), z: 0 }, 1e-12));
    assert.ok(vclose(curve.tangent(length / 2), { x: 1, y: 0, z: 0 }, 1e-12));
  });

  test("returns null when the slack is lost to roundoff", () => {
    const tiny = { x: Number.MIN_VALUE, y: 0, z: 0 };
    assert.equal(prepareSlack({ x: 0, y: 0, z: 0 }, tiny, tiny, Number.MIN_VALUE, Number.MIN_VALUE, 2), null);
  });
});
