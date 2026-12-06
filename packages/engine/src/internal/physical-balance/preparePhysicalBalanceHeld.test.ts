import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceSupportShrink } from "../physical-stance/preparePhysicalStanceSupportShrink";
import { preparePhysicalBalanceHeld } from "./preparePhysicalBalanceHeld";

describe("preparePhysicalBalanceHeld", () => {
  const square: IAutoMovieVector3[] = [
    { x: -0.2, y: 0, z: -0.2 },
    { x: 0.2, y: 0, z: -0.2 },
    { x: 0.2, y: 0, z: 0.2 },
    { x: -0.2, y: 0, z: 0.2 },
  ];

  test("returns the outline itself without an inset", () => {
    assert.equal(preparePhysicalBalanceHeld({ inset: 0 })(square), square);
    assert.equal(preparePhysicalBalanceHeld({ inset: -0.1 })(square), square);
  });

  test("shrinks the outline by a positive inset", () => {
    assert.deepEqual(
      preparePhysicalBalanceHeld({ inset: 0.05 })(square),
      preparePhysicalStanceSupportShrink(0.05)(square),
    );
  });
});
