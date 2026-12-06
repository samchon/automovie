import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareClohessyWiltshire } from "./prepareClohessyWiltshire";
import { prepareCoastPosition } from "./prepareCoastPosition";

describe("prepareCoastPosition", () => {
  test("drifts in a straight line at zero orbital rate", () => {
    const coast = prepareCoastPosition({ x: 1, y: 2, z: 3 }, { x: 0.5, y: -1, z: 2 });
    assert.deepEqual(coast(prepareClohessyWiltshire(0)(4)), { x: 3, y: -2, z: 11 });
  });

  test("returns to its start after one period from the CW periodic state", () => {
    const n: number = 0.001;
    const y0: number = 10;
    // ż₀ = −2 n y₀ removes the secular drift (Clohessy and Wiltshire 1960).
    const coast = prepareCoastPosition({ x: 0, y: y0, z: 0 }, { x: 0, y: 0, z: -2 * n * y0 });
    const end = coast(prepareClohessyWiltshire(n)((2 * Math.PI) / n));
    assert.ok(Math.abs(end.y - y0) < 1e-9 && Math.abs(end.z) < 1e-9 && end.x === 0);
  });
});
