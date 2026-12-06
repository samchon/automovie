import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { prepareChainRoll } from "./prepareChainRoll";

describe("prepareChainRoll", () => {
  test("turns each station about the local forward axis by its twist", () => {
    const roll = prepareChainRoll((distance: number): number => 90 * distance);
    const half = Math.SQRT1_2;
    assert.ok(qclose(roll(1), { x: 0, y: 0, z: half, w: half }, 1e-15));
    assert.ok(qclose(roll(2), { x: 0, y: 0, z: 1, w: 0 }, 1e-15));
  });

  test("leaves an untwisted station unturned", () => {
    assert.deepEqual(prepareChainRoll(() => 0)(3), { x: 0, y: 0, z: 0, w: 1 });
  });
});
