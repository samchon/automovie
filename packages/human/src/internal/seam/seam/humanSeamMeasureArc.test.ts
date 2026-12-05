import type { IAutoMovieHumanSeamConstruction } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamMeasureArc } from "./humanSeamMeasureArc";

describe("humanSeamMeasureArc", () => {
  test("reads the gap, the tangents' angle and the curvature vectors' difference", () => {
    const reading: IAutoMovieHumanSeamConstruction.IMeasure = humanSeamMeasureArc(
      { point: [0, 0], tangent: [1, 0], curvature: [0, 0.5] },
      { point: [3, 4], tangent: [0, 2], curvature: [0, -0.25] },
    );
    assert.equal(reading.gap, 5);
    assert.ok(Math.abs(reading.angle - Math.PI / 2) < 1e-15);
    assert.equal(reading.curvature, 0.75);
  });
});
