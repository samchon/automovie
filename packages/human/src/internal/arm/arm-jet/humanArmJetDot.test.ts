import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetDot } from "./humanArmJetDot";

describe("humanArmJetDot", () => {
  test("differentiates |a(t)|^2 as 2 a . a' and 2 (a'.a' + a . a'')", () => {
    // a(t) = [1 + t, 2t, 3] at t = 0: a.a = 10, d/dt = 2, d2/dt2 = 2 (1 + 4) = 10.
    const a: AutoMovieVector3Jet2 = [
      [1, 1, 0],
      [0, 2, 0],
      [3, 0, 0],
    ];
    assert.deepEqual(humanArmJetDot(a, a), [10, 2, 10]);
  });

  test("is symmetric in its arguments", () => {
    const a: AutoMovieVector3Jet2 = [
      [1, 2, 3],
      [-1, 0, 4],
      [2, 1, -2],
    ];
    const b: AutoMovieVector3Jet2 = [
      [0, 1, 1],
      [3, -2, 0],
      [1, 1, 5],
    ];
    assert.deepEqual(humanArmJetDot(a, b), humanArmJetDot(b, a));
  });
});
