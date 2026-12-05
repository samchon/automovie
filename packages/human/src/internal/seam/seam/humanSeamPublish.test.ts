import type { IAutoMovieArcLengthJet } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamPublish } from "./humanSeamPublish";

describe("humanSeamPublish", () => {
  test("publishes a copy of the point with the unit tangent and curvature vector", () => {
    const point: number[] = [4, 0];
    // A circle of radius 4, with a tangential second derivative that only changes speed.
    const jet: IAutoMovieArcLengthJet = humanSeamPublish(point, [0, 4], [-4, 9]);
    assert.deepEqual(jet.point, [4, 0]);
    assert.notEqual(jet.point, point);
    assert.deepEqual(jet.tangent, [0, 1]);
    assert.ok(Math.abs(jet.curvature[0]! + 0.25) < 1e-15);
    assert.ok(Math.abs(jet.curvature[1]!) < 1e-15);
  });
});
