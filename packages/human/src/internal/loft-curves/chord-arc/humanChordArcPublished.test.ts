import type { IAutoMovieArcLengthJet, IAutoMovieHumanChordArc } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanChordArcPublished } from "./humanChordArcPublished";

describe("humanChordArcPublished", () => {
  const a: IAutoMovieHumanChordArc.IEnd = { point: [0, 0], tangent: [1, 0], curvature: [0, 0] };
  const b: IAutoMovieHumanChordArc.IEnd = { point: [2, 0], tangent: [1, 0], curvature: [0, 0] };

  test("publishes the bowed middle's unit tangent and curvature vector", () => {
    // At the middle d1 = (2, 0) and d2 = (0, 24 f): the curvature is d2 / |d1|^2 = (0, 6 f).
    const jet: IAutoMovieArcLengthJet = humanChordArcPublished(a, b, 0.5, 0.5);
    assert.ok(Math.abs(jet.tangent[0]! - 1) < 1e-15 && Math.abs(jet.tangent[1]!) < 1e-15);
    assert.ok(Math.abs(jet.curvature[0]!) < 1e-14 && Math.abs(jet.curvature[1]! - 3) < 1e-13);
  });

  test("publishes no curvature along an unbowed chord", () => {
    assert.ok(Math.hypot(...humanChordArcPublished(a, b, 0, 0.3).curvature) < 1e-14);
  });
});
