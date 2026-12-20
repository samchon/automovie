import { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IHingedSwivelScore } from "../kinematics/hinged-swivel/IHingedSwivelScore";

import { prepareRefineHingedSwivel } from "./prepareRefineHingedSwivel";

const HINGED_SWIVEL_GOLDEN = AutoMovieGeometryHingedArmSwivel.GOLDEN;

interface ICandidate extends IHingedSwivelScore {
  readonly angle: number;
}

describe("prepareRefineHingedSwivel", (): void => {
  const better = (a: ICandidate, b: ICandidate): boolean =>
    a.overshoot !== b.overshoot ? a.overshoot < b.overshoot : a.deviation < b.deviation;

  test("converges on a smooth quadratic deviation minimum within golden-section bracket accuracy", (): void => {
    const refine = prepareRefineHingedSwivel<ICandidate>(better, 18, 2);
    const winner = refine(
      (angle: number): ICandidate => ({
        angle,
        overshoot: 0,
        deviation: (angle - 37.35) ** 2 + 1,
      }),
      37,
    );
    const maxWidth: number = 4 * HINGED_SWIVEL_GOLDEN ** 18;
    assert.ok(Math.abs(winner.angle - 37.35) <= maxWidth, `angle ${winner.angle}`);
  });

  test("prefers legal zero-overshoot swivels over illegal candidates inside the bracket", (): void => {
    const refine = prepareRefineHingedSwivel<ICandidate>(better, 14, 5);
    const winner = refine(
      (angle: number): ICandidate => ({
        angle,
        overshoot: angle < 12 ? 12 - angle : 0,
        deviation: (angle - 10) ** 2,
      }),
      10,
    );
    assert.equal(winner.overshoot, 0);
    assert.ok(Math.abs(winner.angle - 12) <= 0.05, `angle ${winner.angle}`);
  });
});
