import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { lieDownBearingLowest } from "./lieDownBearingLowest";

function socket(socket: IAutoMovieMotionHumanFoot.Socket, y: number): IAutoMovieMotionHumanFoot.ISocket {
  return { socket, point: { x: 0, y, z: 0 } };
}

describe("lieDownBearingLowest", () => {
  test("finds the lowest socket of the sole", () => {
    assert.equal(lieDownBearingLowest([socket("heel", 0.03), socket("ball", 0.01), socket("toe", 0.02)]), 1);
    assert.equal(lieDownBearingLowest([socket("heel", -0.2), socket("ball", 0.01)]), 0);
  });

  test("keeps the first of sockets at the same height", () => {
    assert.equal(lieDownBearingLowest([socket("heel", 0.02), socket("ball", 0.01), socket("toe", 0.01)]), 1);
  });
});
