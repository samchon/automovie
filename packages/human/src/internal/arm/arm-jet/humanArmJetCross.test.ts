import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetCross } from "./humanArmJetCross";

describe("humanArmJetCross", () => {
  test("crosses the values and differentiates by the product rule", () => {
    // a(t) = x + t y, b = z: a x b = y... value x x z = -y, derivative y x z = x.
    const a: AutoMovieVector3Jet2 = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ];
    const b: AutoMovieVector3Jet2 = [
      [0, 0, 0],
      [0, 0, 0],
      [1, 0, 0],
    ];
    const c = humanArmJetCross(a, b);
    assert.deepEqual([c[0][0], c[1][0], c[2][0]].map((v: number): number => v + 0), [0, -1, 0]);
    assert.deepEqual([c[0][1], c[1][1], c[2][1]].map((v: number): number => v + 0), [1, 0, 0]);
  });

  test("gives (a x b)'' = a'' x b + 2 a' x b' + a x b''", () => {
    // a(t) = [t, t^2/2, 0] at 0 and b(t) = [0, 1, t]: a'' x b = [0,1,0] x [0,1,0] = 0;
    // 2 a' x b' = 2 [1,0,0] x [0,0,1] = [0,-2,0].
    const a: AutoMovieVector3Jet2 = [
      [0, 1, 0],
      [0, 0, 1],
      [0, 0, 0],
    ];
    const b: AutoMovieVector3Jet2 = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ];
    const c = humanArmJetCross(a, b);
    assert.deepEqual([c[0][2], c[1][2], c[2][2]].map((v: number): number => v + 0), [0, -2, 0]);
  });
});
