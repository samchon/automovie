import type { IAutoMovieHumanChordArc } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanChordArcJet } from "./humanChordArcJet";

describe("humanChordArcJet", () => {
  const a: IAutoMovieHumanChordArc.IEnd = { point: [0, 0], tangent: [1, 0], curvature: [0, 0] };
  const b: IAutoMovieHumanChordArc.IEnd = { point: [2, 0], tangent: [1, 0], curvature: [0, 0] };

  test("meets each end's point and arc-length jet, scaled to the chord", () => {
    const bent: IAutoMovieHumanChordArc.IEnd = { point: [0, 0], tangent: [0.6, 0.8], curvature: [0.4, -0.3] };
    const [p0, d0, s0] = humanChordArcJet(bent, b, 0.7, 0);
    assert.deepEqual(p0, [0, 0]);
    // The chord is 2 mm long: the speed is 2 and the second derivative 4 times the curvature.
    assert.deepEqual(d0, [1.2, 1.6]);
    assert.deepEqual(s0, [1.6, -1.2]);
    const [p1] = humanChordArcJet(bent, b, 0.7, 1);
    assert.ok(Math.abs(p1[0]! - 2) < 1e-15 && Math.abs(p1[1]!) < 1e-15);
  });

  test("is the chord itself with no fullness, and bows by the fullness at its middle", () => {
    for (const xi of [0.1, 0.5, 0.75]) {
      const [p, d1] = humanChordArcJet(a, b, 0, xi);
      assert.ok(Math.abs(p[0]! - 2 * xi) < 1e-15 && Math.abs(p[1]!) < 1e-15);
      assert.ok(Math.abs(d1[0]! - 2) < 1e-14);
    }
    // The bump 64 xi^3 (1 - xi)^3 peaks at 1 in the middle with zero slope and second derivative -24, along the outward normal (0, -1).
    const [p, d1, d2] = humanChordArcJet(a, b, 0.5, 0.5);
    assert.ok(Math.abs(p[0]! - 1) < 1e-15 && Math.abs(p[1]! + 0.5) < 1e-15);
    assert.ok(Math.abs(d1[0]! - 2) < 1e-14 && Math.abs(d1[1]!) < 1e-15);
    assert.ok(Math.abs(d2[0]!) < 1e-14 && Math.abs(d2[1]! - 12) < 1e-13);
  });

  test("refuses coincident ends", () => {
    assert.throws(() => humanChordArcJet(a, { ...b, point: [0, 0] }, 0, 0.5), /two distinct guide points/);
  });
});
