import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAirborneOwnedInstant } from "../airborne-motion/IAirborneOwnedInstant";
import { airborneRotationPrepareRate } from "./airborneRotationPrepareRate";

const instant = (relative: IAutoMovieVector3): IAirborneOwnedInstant => ({
  inertia: { moments: { x: 2, y: 4, z: 8 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  relative,
});

describe("airborneRotationPrepareRate", (): void => {
  test("solves I w = L - L_rel through the principal tensor", (): void => {
    // (5, 4, 8) - (1, 0, 0) = (4, 4, 8), divided by the moments (2, 4, 8).
    assert.deepEqual(airborneRotationPrepareRate({ x: 5, y: 4, z: 8 })(instant({ x: 1, y: 0, z: 0 })), { x: 2, y: 1, z: 1 });
  });

  test("solves through the instant's own factor when it carries one", (): void => {
    const rate = airborneRotationPrepareRate({ x: 6, y: 0, z: 3 });
    const factored: IAirborneOwnedInstant = {
      ...instant({ x: 0, y: 0, z: 0 }),
      factor: {
        apply: (v: IAutoMovieVector3): IAutoMovieVector3 => ({ x: 3 * v.x, y: 3 * v.y, z: 3 * v.z }),
        solve: (v: IAutoMovieVector3): IAutoMovieVector3 => ({ x: v.x / 3, y: v.y / 3, z: v.z / 3 }),
      },
    };
    assert.deepEqual(rate(factored), { x: 2, y: 0, z: 1 });
  });

  test("keeps the momentum it was prepared with", (): void => {
    const momentum: IAutoMovieVector3 = { x: 2, y: 4, z: 8 };
    const rate = airborneRotationPrepareRate(momentum);
    momentum.x = 100;
    assert.deepEqual(rate(instant({ x: 0, y: 0, z: 0 })), { x: 1, y: 1, z: 1 });
  });
});
