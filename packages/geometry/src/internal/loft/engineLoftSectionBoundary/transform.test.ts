import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { transform } from "./transform";
import type {
  IAutoMovieLoftSectionBoundaryControls,
} from "../../../geometry/loft/IAutoMovieLoftSectionBoundaryControls";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";

describe("transform", () => {
  test("maps extents to log and shoulders to logit by the chain rule", () => {
    // v = 2 e^{0.1 s}: log v is linear with slope 0.1 and no curvature.
    const extent: IAutoMovieViewSectionField.IStationJet = [2, 0.2, 0.02];
    // At v = 1/2: logit 0, slope v'/(v(1-v)) = 4 v', curvature 4 v'' + 0.
    const shoulder: IAutoMovieViewSectionField.IStationJet = [0.5, 0.25, 0.5];
    const out: IAutoMovieLoftSectionBoundaryControls = transform({
      extents: [extent, extent, extent, extent],
      shoulders: [shoulder, shoulder, shoulder, shoulder],
    });
    for (let q: number = 0; q < 4; ++q) {
      assert.equal(out.value[q], Math.log(2));
      assert.ok(Math.abs(out.slope[q]! - 0.1) < 1e-15);
      assert.ok(Math.abs(out.curvature[q]!) < 1e-15);
      assert.equal(out.value[q + 4], 0);
      assert.equal(out.slope[q + 4], 1);
      assert.equal(out.curvature[q + 4], 2);
    }
  });

  test("adds the logistic curvature term off the midpoint", () => {
    // v = 0.8, v' = 0.16: slope 0.16 / 0.16 = 1, curvature 0 + (1.6 - 1) * 1.
    const shoulder: IAutoMovieViewSectionField.IStationJet = [0.8, 0.16, 0];
    const out: IAutoMovieLoftSectionBoundaryControls = transform({
      extents: [[1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0]],
      shoulders: [shoulder, shoulder, shoulder, shoulder],
    });
    assert.ok(Math.abs(out.value[4]! - Math.log(4)) < 1e-15);
    assert.ok(Math.abs(out.slope[4]! - 1) < 1e-14);
    assert.ok(Math.abs(out.curvature[4]! - 0.6) < 1e-14);
  });
});
