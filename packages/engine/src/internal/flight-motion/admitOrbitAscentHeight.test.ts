import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IOrbitAscentFlight } from "./IOrbitAscentFlight";
import { admitOrbitAscentHeight } from "./admitOrbitAscentHeight";

const sample: IOrbitAscentFlight = { distance: 100, height: 50, ahead: 20, up: 10 };
const pad = { x: 1, y: 2, z: 3 };

describe("admitOrbitAscentHeight", (): void => {
  test("admits a craft that stays above the pad", (): void => {
    assert.equal(admitOrbitAscentHeight(sample, 5, 30, 45, pad), null);
  });

  test("refuses a lowest height or a sample at or below the pad", (): void => {
    for (const [lowest, height] of [
      [0, 50],
      [-1, 50],
      [5, 0],
    ] as const) {
      const refusal = admitOrbitAscentHeight({ ...sample, height }, lowest, 30, 45, pad);
      assert.equal(refusal?.type, "ground");
      assert.equal(refusal?.axis, "pitch");
      assert.equal(refusal?.value, lowest);
      assert.deepEqual(refusal?.feasible, { type: "range", minimum: 0, maximum: null, unit: "m" });
    }
  });

  test("refuses an overflowed state or world placement as a precision failure at burnout", (): void => {
    for (const [overflowed, lowest, place] of [
      [{ ...sample, up: Infinity }, 5, pad],
      [sample, -Infinity, pad],
      [{ ...sample, height: Number.MAX_VALUE }, 5, { x: 0, y: Number.MAX_VALUE, z: 0 }],
      [{ ...sample, distance: Number.MAX_VALUE }, 5, { x: Number.MAX_VALUE, y: 0, z: 0 }],
    ] as const) {
      const refusal = admitOrbitAscentHeight(overflowed, lowest, 30, 45, place);
      assert.equal(refusal?.type, "precision");
      assert.equal(refusal?.axis, "burnout");
      assert.equal(refusal?.value, 30);
    }
  });
});
