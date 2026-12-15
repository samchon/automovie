import { nclose } from "@automovie/config";
import type { IAutoMovieArcLengthJet, IAutoMovieHumanChordArc } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanChordArc } from "./AutoMovieHumanChordArc";

const near = (a: readonly number[], b: readonly number[], eps: number): boolean =>
  a.every((x: number, k: number): boolean => nclose(x, b[k]!, eps));

/** Two guides on the circle of radius 10 about the origin, a quarter turn apart, travelling counter-clockwise. */
const A: IAutoMovieHumanChordArc.IEnd = { point: [10, 0], tangent: [0, 1], curvature: [-0.1, 0] };
const B: IAutoMovieHumanChordArc.IEnd = { point: [0, 10], tangent: [-1, 0], curvature: [0, -0.1] };

/**
 * A section sector between two guides.
 *
 * Scenarios:
 *
 * 1. The sector leaves and reaches its guides with their points, tangents
 *    and curvatures, whatever its fullness.
 * 2. Fullness moves only the interior: at the middle the sector stands that
 *    far further along the chord's outward normal.
 * 3. Its published jet is its own derivatives by arc length.
 * 4. Coincident guides are refused.
 */
describe("AutoMovieHumanChordArc", (): void => {
  test("meets both guides with their jets", (): void => {
    for (const fullness of [0, 1.5, -2]) {
      for (const [xi, end] of [[0, A], [1, B]] as const) {
        const jet: IAutoMovieArcLengthJet = AutoMovieHumanChordArc.published(A, B, fullness, xi);
        assert.ok(near(jet.point, end.point, 1e-12), `${fullness} ${xi}`);
        assert.ok(near(jet.tangent, end.tangent, 1e-12));
        assert.ok(near(jet.curvature, end.curvature, 1e-12));
      }
    }
  });

  test("bulges its middle along the chord's outward normal", (): void => {
    const plain: number[] = AutoMovieHumanChordArc.jet(A, B, 0, 0.5)[0];
    const full: number[] = AutoMovieHumanChordArc.jet(A, B, 3, 0.5)[0];
    // The chord runs from (10, 0) to (0, 10); its outward normal is (1, 1) / sqrt 2.
    assert.ok(near([full[0]! - plain[0]!, full[1]! - plain[1]!], [3 / Math.SQRT2, 3 / Math.SQRT2], 1e-12));
    const quarter: number[] = AutoMovieHumanChordArc.jet(A, B, 3, 0.25)[0];
    const quarterPlain: number[] = AutoMovieHumanChordArc.jet(A, B, 0, 0.25)[0];
    assert.ok(Math.hypot(quarter[0]! - quarterPlain[0]!, quarter[1]! - quarterPlain[1]!) < 3);
  });

  test("publishes its own arc-length jet", (): void => {
    const xi: number = 0.37;
    const [, d1, d2] = AutoMovieHumanChordArc.jet(A, B, 1.2, xi);
    const jet: IAutoMovieArcLengthJet = AutoMovieHumanChordArc.published(A, B, 1.2, xi);
    const speed: number = Math.hypot(d1[0]!, d1[1]!);
    assert.ok(near(jet.tangent, [d1[0]! / speed, d1[1]! / speed], 1e-12));
    // The curvature vector is the normal part of p'' over |p'|^2.
    const cross: number = (d1[0]! * d2[1]! - d1[1]! * d2[0]!) / (speed * speed * speed);
    assert.ok(nclose(jet.curvature[0]! * -jet.tangent[1]! + jet.curvature[1]! * jet.tangent[0]!, cross, 1e-12));
    assert.ok(nclose(jet.curvature[0]! * jet.tangent[0]! + jet.curvature[1]! * jet.tangent[1]!, 0, 1e-12));
  });

  test("refuses coincident guides", (): void => {
    assert.throws(() => AutoMovieHumanChordArc.jet(A, A, 0, 0.5), /two distinct guide points/u);
  });
});
