import type { IAutoMovieHumanSeamKnot } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamKnot } from "./humanSeamKnot";
import { humanSeamKnotControls } from "./humanSeamKnotControls";

describe("humanSeamKnotControls", () => {
  test("is the inverse of reading the knot's jet", () => {
    const jet: IAutoMovieHumanSeamKnot.Jet = [
      [3, -1],
      [0.5, 2],
      [-4, 0.25],
    ];
    for (const h of [0.25, 1, 3]) {
      const [before, at, after] = humanSeamKnotControls(jet, h);
      const read: IAutoMovieHumanSeamKnot.Jet = humanSeamKnot(before, at, after, h);
      for (let k: number = 0; k < 3; k++)
        for (let c: number = 0; c < 2; c++) assert.ok(Math.abs(read[k]![c]! - jet[k]![c]!) < 1e-12);
    }
  });

  test("places the centre control h^2 / 6 of the second derivative inside the point", () => {
    assert.deepEqual(humanSeamKnotControls([[1], [2], [6]], 1), [[1], [0], [5]]);
  });
});
