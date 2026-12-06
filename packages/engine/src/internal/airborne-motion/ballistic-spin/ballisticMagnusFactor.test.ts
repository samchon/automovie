import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ballisticMagnusFactor } from "./ballisticMagnusFactor";

describe("ballisticMagnusFactor", (): void => {
  const spin = { angular: { x: 0, y: 0, z: 10 }, mass: 0.6, gyration: 0.1 };

  test("is the lift coefficient times air density times sphere volume over mass", (): void => {
    // MuJoCo mj_viscousForces: magnus lift rho V (w x v), V = 4 pi r^3 / 3.
    const r: number = 0.12;
    const expected: number = (0.5 * 1.2 * ((4 / 3) * Math.PI * r ** 3)) / 0.6;
    assert.equal(ballisticMagnusFactor({ ...spin, magnus: 0.5, density: 1.2 }, r), expected);
  });

  test("vanishes for a point ball, a zero coefficient or a vacuum", (): void => {
    assert.equal(ballisticMagnusFactor({ ...spin, density: 1.2 }, 0), 0);
    assert.equal(ballisticMagnusFactor({ ...spin, magnus: 0, density: 1.2 }, 0.1), 0);
    assert.equal(ballisticMagnusFactor({ ...spin, density: 0 }, 0.1), 0);
  });
});
