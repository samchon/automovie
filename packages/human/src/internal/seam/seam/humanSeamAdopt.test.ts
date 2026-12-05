import type { IAutoMovieArcLengthJet } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamAdopt } from "./humanSeamAdopt";

describe("humanSeamAdopt", () => {
  const jet: IAutoMovieArcLengthJet = { point: [1, 2, 3], tangent: [0, 0.6, 0.8], curvature: [0.5, 0, 0] };

  test("scales the tangent by the speed and the curvature by its square", () => {
    const [p, d1, d2] = humanSeamAdopt(jet, 2);
    assert.deepEqual(p, [1, 2, 3]);
    assert.notEqual(p, jet.point);
    assert.deepEqual(d1, [0, 1.2, 1.6]);
    assert.deepEqual(d2, [2, 0, 0]);
  });

  test("adds an acceleration along the tangent to the second derivative", () => {
    assert.deepEqual(humanSeamAdopt(jet, 1, 5)[2], [0.5, 3, 4]);
  });

  test("refuses a negative speed and admits a stop", () => {
    assert.throws(() => humanSeamAdopt(jet, -0.1), /speed of at least 0/);
    assert.deepEqual(humanSeamAdopt(jet, 0)[1], [0, 0, 0]);
  });
});
