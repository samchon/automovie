import type { IAutoMovieMotionHumanSupportCarry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { translate } from "./translate";

describe("translate", () => {
  test("raises every point by the rise and turns nothing", () => {
    const carry: IAutoMovieMotionHumanSupportCarry.ICarry = translate(0.35);
    assert.deepEqual(carry.point({ x: 1, y: -0.2, z: 4 }), {
      x: 1,
      y: -0.2 + 0.35,
      z: 4,
    });
    assert.deepEqual(carry.turn, { x: 0, y: 0, z: 0, w: 1 });
    assert.equal(carry.yaw, 0);
  });

  test("lowers for a negative rise and is undone by its opposite", () => {
    const down: IAutoMovieMotionHumanSupportCarry.ICarry = translate(-0.5);
    const up: IAutoMovieMotionHumanSupportCarry.ICarry = translate(0.5);
    assert.deepEqual(up.point(down.point({ x: 0, y: 2, z: 0 })), {
      x: 0,
      y: 2,
      z: 0,
    });
  });
});
