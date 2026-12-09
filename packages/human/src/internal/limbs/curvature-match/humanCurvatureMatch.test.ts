import { nclose, throwsError } from "@automovie/config";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import { humanConicSectionMeet } from "../../conic/conic-section/humanConicSectionMeet";
import type { IHumanCurvatureMatchParams } from "./IHumanCurvatureMatchParams";
import { blendHumanCurvatureMatch } from "./blendHumanCurvatureMatch";
import { humanCurvatureMatchShare } from "./humanCurvatureMatchShare";
import { humanCurvatureMatchSpec } from "./humanCurvatureMatchSpec";
import { mirrorHumanCurvatureMatch } from "./mirrorHumanCurvatureMatch";

/**
 * Compute exact endpoint curvature `kappa = |det(Q - P0, P2 - Q)| / (w^2 * |leg|^3)`
 * of a rational quadratic Bezier arc (Farin, Curves and Surfaces for CAGD).
 */
function rationalConicEndpointCurvature(
  p0: AutoMovieVector2Tuple,
  q: AutoMovieVector2Tuple,
  p2: AutoMovieVector2Tuple,
  shoulder: number,
  atEnd: boolean,
): number {
  const w: number = shoulder / (1 - shoulder);
  const leg: number = atEnd
    ? Math.hypot(p2[0] - q[0], p2[1] - q[1])
    : Math.hypot(q[0] - p0[0], q[1] - p0[1]);
  const area2: number = Math.abs(
    (q[0] - p0[0]) * (p2[1] - q[1]) - (q[1] - p0[1]) * (p2[0] - q[0]),
  );
  return area2 / (w * w * leg * leg * leg);
}

/** Synthetic 4-anchor oval chain with intentionally mismatched adjacent shoulders at anchor 1. */
function syntheticAsymmetricChain(): IAutoMovieViewChain.IInput {
  return {
    points: [
      [20, 0],
      [0, 14],
      [-18, 0],
      [0, -16],
    ],
    tangents: [
      [0, 1],
      [-1, 0],
      [0, -1],
      [1, 0],
    ],
    shoulders: [0.35, 0.62, 0.45, 0.45],
  };
}

describe("humanCurvatureMatch", () => {
  const WINDOW: IHumanCurvatureMatchParams = {
    anchor: 1,
    startStationMm: 10,
    enterStationMm: 20,
    leaveStationMm: 30,
    endStationMm: 50,
  };

  test("evaluates C2 quintic plateau share identically 0 outside, 1 on plateau, and monotone on ramps", () => {
    assert.strictEqual(humanCurvatureMatchShare(0, WINDOW), 0);
    assert.strictEqual(humanCurvatureMatchShare(10, WINDOW), 0);
    assert.strictEqual(humanCurvatureMatchShare(50, WINDOW), 0);
    assert.strictEqual(humanCurvatureMatchShare(80, WINDOW), 0);

    for (const s of [20, 22, 25, 30]) {
      assert.strictEqual(humanCurvatureMatchShare(s, WINDOW), 1);
    }

    // Midpoints of C2 quintic ramps hit exact 0.5.
    assert.ok(nclose(humanCurvatureMatchShare(15, WINDOW), 0.5, 1e-12));
    assert.ok(nclose(humanCurvatureMatchShare(40, WINDOW), 0.5, 1e-12));

    // Strictly increasing on (10, 20), strictly decreasing on (30, 50).
    let prev: number = 0;
    for (let s: number = 11; s <= 19; ++s) {
      const value: number = humanCurvatureMatchShare(s, WINDOW);
      assert.ok(value > prev && value < 1);
      prev = value;
    }
    prev = 1;
    for (let s: number = 32; s <= 48; s += 2) {
      const value: number = humanCurvatureMatchShare(s, WINDOW);
      assert.ok(value < prev && value > 0);
      prev = value;
    }

    // Vanishing first derivative at all four window knots.
    const eps: number = 1e-5;
    assert.ok(humanCurvatureMatchShare(10 + eps, WINDOW) / eps < 1e-8);
    assert.ok((1 - humanCurvatureMatchShare(20 - eps, WINDOW)) / eps < 1e-8);
    assert.ok((1 - humanCurvatureMatchShare(30 + eps, WINDOW)) / eps < 1e-8);
    assert.ok(humanCurvatureMatchShare(50 - eps, WINDOW) / eps < 1e-8);
  });

  test("equalizes adjacent conic endpoint curvatures to their exact geometric mean on plateau and preserves positivity", () => {
    const layout: IAutoMovieHumanConicSection.ILayout =
      humanConicSectionLimb(0);
    const chain: IAutoMovieViewChain.IInput = syntheticAsymmetricChain();

    // Outside window: exact identity on stored shoulders.
    const [outPrev, outCurr]: readonly [number, number] =
      blendHumanCurvatureMatch(chain, layout, 5, WINDOW);
    assert.strictEqual(outPrev, chain.shoulders[0]);
    assert.strictEqual(outCurr, chain.shoulders[1]);

    // Original endpoint curvatures meeting at anchor 1.
    const qPrev: AutoMovieVector2Tuple = humanConicSectionMeet(
      chain.points[0]!,
      chain.tangents[0]!,
      chain.points[1]!,
      chain.tangents[1]!,
    );
    const qCurr: AutoMovieVector2Tuple = humanConicSectionMeet(
      chain.points[1]!,
      chain.tangents[1]!,
      chain.points[2]!,
      chain.tangents[2]!,
    );
    const kappaBefore0: number = rationalConicEndpointCurvature(
      chain.points[0]!,
      qPrev,
      chain.points[1]!,
      chain.shoulders[0]!,
      true,
    );
    const kappaAfter0: number = rationalConicEndpointCurvature(
      chain.points[1]!,
      qCurr,
      chain.points[2]!,
      chain.shoulders[1]!,
      false,
    );
    const geometricMean: number = Math.sqrt(kappaBefore0 * kappaAfter0);

    // On plateau (share = 1): both endpoint curvatures equal exact geometric mean!
    const [fullPrev, fullCurr]: readonly [number, number] =
      blendHumanCurvatureMatch(chain, layout, 25, WINDOW);
    assert.ok(fullPrev > 0 && fullPrev < 1);
    assert.ok(fullCurr > 0 && fullCurr < 1);
    const kappaBefore1: number = rationalConicEndpointCurvature(
      chain.points[0]!,
      qPrev,
      chain.points[1]!,
      fullPrev,
      true,
    );
    const kappaAfter1: number = rationalConicEndpointCurvature(
      chain.points[1]!,
      qCurr,
      chain.points[2]!,
      fullCurr,
      false,
    );
    assert.ok(nclose(kappaBefore1, geometricMean, 1e-12));
    assert.ok(nclose(kappaAfter1, geometricMean, 1e-12));

    // At ramp midpoint (share = 0.5): rational weight is geometric mean of original and matched weights.
    const [midPrev, midCurr]: readonly [number, number] =
      blendHumanCurvatureMatch(chain, layout, 15, WINDOW);
    const w0Prev: number = chain.shoulders[0]! / (1 - chain.shoulders[0]!);
    const w1Prev: number = fullPrev / (1 - fullPrev);
    const wMidPrev: number = midPrev / (1 - midPrev);
    assert.ok(nclose(wMidPrev, Math.sqrt(w0Prev * w1Prev), 1e-12));
    assert.ok(midCurr > 0 && midCurr < 1);
  });

  test("mirrors anchor indices as an exact bilateral involution and builds valid ICurvatureMatch spec", () => {
    const spec: {
      readonly anchor: number;
      readonly stations: readonly [number, number, number, number];
    } = humanCurvatureMatchSpec(WINDOW);
    assert.strictEqual(spec.anchor, 1);
    assert.deepStrictEqual(spec.stations, [10, 20, 30, 50]);

    for (let k: number = 0; k < 8; ++k) {
      const m1: IHumanCurvatureMatchParams = mirrorHumanCurvatureMatch(
        { ...WINDOW, anchor: k },
        8,
      );
      const m2: IHumanCurvatureMatchParams = mirrorHumanCurvatureMatch(m1, 8);
      assert.strictEqual(m2.anchor, k);
      assert.strictEqual(m1.anchor, (8 - k) % 8);
    }
    // Anchors 0 and K/2 lie on the symmetry plane and are fixed points.
    assert.strictEqual(
      mirrorHumanCurvatureMatch({ ...WINDOW, anchor: 0 }, 8).anchor,
      0,
    );
    assert.strictEqual(
      mirrorHumanCurvatureMatch({ ...WINDOW, anchor: 4 }, 8).anchor,
      4,
    );
  });

  test("refuses non-monotonic station windows and out-of-range anchor indices", () => {
    assert.ok(
      throwsError(
        () => humanCurvatureMatchSpec({ ...WINDOW, anchor: -1 }),
        "non-negative integer",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          humanCurvatureMatchSpec({
            ...WINDOW,
            startStationMm: 20,
            enterStationMm: 20,
          }),
        "startStationMm < enterStationMm",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          humanCurvatureMatchSpec({
            ...WINDOW,
            enterStationMm: 35,
            leaveStationMm: 30,
          }),
        "enterStationMm <= leaveStationMm",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          humanCurvatureMatchSpec({
            ...WINDOW,
            leaveStationMm: 50,
            endStationMm: 50,
          }),
        "leaveStationMm < endStationMm",
      ),
    );
    assert.ok(
      throwsError(
        () => mirrorHumanCurvatureMatch({ ...WINDOW, anchor: 8 }, 8),
        "anchorCount",
      ),
    );
  });
});
