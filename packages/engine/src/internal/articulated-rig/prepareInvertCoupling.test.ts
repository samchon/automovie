import type { IAutoMovieJointCoupling } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareApplyCoupling } from "./prepareApplyCoupling";
import { prepareInvertCoupling } from "./prepareInvertCoupling";

describe("prepareInvertCoupling", () => {
  test("inverts each coupling kind back to its leader", () => {
    const couplings: readonly [IAutoMovieJointCoupling, readonly number[]][] = [
      [{ type: "ratio", leader: "drive", ratio: -2, offset: 5 }, [-10, 0, 7]],
      [{ type: "crankSlider", leader: "drive", crank: 1, rod: 3, dead: 30 }, [40, 90, 200]],
      [{ type: "table", leader: "drive", points: [{ leader: 0, follower: 0 }, { leader: 10, follower: 20 }] }, [0, 2.5, 10]],
      [{ type: "table", leader: "drive", points: [{ leader: 0, follower: 20 }, { leader: 10, follower: 0 }] }, [0, 2.5, 10]],
    ];
    for (const [coupling, leaders] of couplings) {
      const apply = prepareApplyCoupling(coupling);
      const invert = prepareInvertCoupling(coupling);
      for (const leader of leaders) assert.ok(Math.abs(invert(apply(leader)) - leader) <= 1e-9, `${coupling.type} ${leader}`);
    }
  });
});
