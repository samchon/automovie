import type { IAutoMovieMotionHumanSupportCarry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { stance } from "./stance";

describe("stance", () => {
  test("carries every point the distance along the line without turning", () => {
    const carry: IAutoMovieMotionHumanSupportCarry.ICarry = stance({ x: 0, y: 0, z: 1 }, 0.5);
    assert.deepEqual(carry.point({ x: 1, y: 2, z: 3 }), { x: 1, y: 2, z: 3.5 });
    assert.deepEqual(carry.turn, { x: 0, y: 0, z: 0, w: 1 });
    assert.equal(carry.yaw, 0);
  });
});
