import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import { bearing } from "./bearing";

function sockets(heel: number, ball: number, toe: number): IAutoMovieMotionHumanFoot.ISocket[] {
  return [
    { socket: "heel", point: { x: 0, y: heel, z: -0.1 } },
    { socket: "ball", point: { x: 0, y: ball, z: 0.1 } },
    { socket: "toe", point: { x: 0, y: toe, z: 0.15 } },
  ];
}

test("bears on a heel within the bearing height of the lowest fore socket", (): void => {
  assert.equal(bearing(sockets(0, 0, 0)), true);
  assert.equal(bearing(sockets(0.004, 0.002, 0.01)), true);
  assert.equal(bearing(sockets(-0.03, 0, 0)), true);
});

test("lifts a heel raised past the bearing height above the lowest fore socket", (): void => {
  assert.equal(bearing(sockets(0.002 + 2 * HUMAN_FOOT_BEARING, 0.002, 0.05)), false);
  assert.equal(bearing(sockets(0.05, 0.03, 0)), false);
});
