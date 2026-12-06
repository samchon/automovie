import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ICarrySolidBlendRailAcross } from "./ICarrySolidBlendRailAcross";
import type { ICarrySolidBlendRailChart } from "./ICarrySolidBlendRailChart";
import { carrySolidBlendRailTransverse } from "./carrySolidBlendRailTransverse";

describe("carrySolidBlendRailTransverse", () => {
  // A rail running along +u at every clock.
  const rail = { at: () => ({ p: [0, 0], d1: [1, 0], d2: [0, 0] }), jerk: () => [0, 0] } as unknown as ICarrySolidBlendRailChart;
  const across = (y: (c: number) => number): ICarrySolidBlendRailAcross => ({
    at: (c: number) => ({ p: [0, y(c)], d1: [0, 0], d2: [0, 0] }),
    bounds: [0, 1],
  });

  test("admits a direction crossing the rail to the signed side at every sample", () => {
    // (0, y) x (1, 0) = -y, so a direction toward -v crosses to the positive side.
    assert.equal(carrySolidBlendRailTransverse(rail, across(() => -1), 1, 3), true);
    assert.equal(carrySolidBlendRailTransverse(rail, across(() => 1), -1, 3), true);
  });

  test("refuses a direction on the other side or along the rail at any sample", () => {
    assert.equal(carrySolidBlendRailTransverse(rail, across(() => 1), 1, 3), false);
    // The quarter-turn sample of 4 * count = 4 samples per turn lands on c = pi.
    assert.equal(carrySolidBlendRailTransverse(rail, across((c: number) => (c === Math.PI ? 0 : -1)), 1, 1), false);
  });
});
