import type { IAutoMovieHumanSeam } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamRibbon } from "./humanSeamRibbon";

describe("humanSeamRibbon", () => {
  // S(s, t) = (s, t, s^2 + 3 s t + 2 t^2): S_ss = (0, 0, 2), S_st = (0, 0, 3), S_tt = (0, 0, 4).
  const owner: IAutoMovieHumanSeam.ISurfaceJet = {
    point: [0, 0, 0],
    along: [1, 0, 0],
    alongSecond: [0, 0, 2],
    across: [0, 1, 0],
    acrossSecond: [0, 0, 4],
    twist: [0, 0, 3],
  };

  test("is the first and second derivative of the surface along t -> (beta t, alpha t)", () => {
    // c(t) = S(-t, 2t) = (-t, 2t, (1 - 6 + 8) t^2): c'(0) = (-1, 2, 0), c''(0) = (0, 0, 6).
    const [first, second] = humanSeamRibbon(owner, 2, -1);
    assert.deepEqual(first, [-1, 2, 0]);
    assert.deepEqual(second, [0, 0, 6]);
  });

  test("refuses a cross share that is not positive", () => {
    assert.throws(() => humanSeamRibbon(owner, 0, 1), /positive cross share/);
  });
});
