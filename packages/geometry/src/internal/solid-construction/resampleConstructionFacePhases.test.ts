import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { describe, test } from "vitest";

import { resampleConstructionFacePhases } from "./resampleConstructionFacePhases";

describe("resampleConstructionFacePhases", (): void => {
  const TURN: number = 2 * Math.PI;

  test("produces exact uniform periodic phases with quarter-turn alignment", (): void => {
    const phases: number[] = resampleConstructionFacePhases(
      [0, 1, 2, 3, 4, 5],
      TURN,
      24,
    );
    assert.equal(phases.length, 24);
    assert.equal(phases[0], 0);
    assert.ok(nclose(phases[6]!, Math.PI / 2, 1e-12));
    assert.ok(nclose(phases[12]!, Math.PI, 1e-12));
    assert.ok(nclose(phases[18]!, (3 * Math.PI) / 2, 1e-12));
    for (let k: number = 1; k < phases.length; ++k)
      assert.ok(phases[k]! > phases[k - 1]!);
  });

  test("preserves exact bilateral reflection symmetry and concentrates anterior phases under symmetric windows", (): void => {
    const phases: number[] = resampleConstructionFacePhases(
      [0, 1, 2, 3],
      TURN,
      48,
      [
        { start: 0, end: Math.PI / 3, weight: 3 },
        { start: TURN - Math.PI / 3, end: TURN, weight: 3 },
      ],
    );
    assert.equal(phases.length, 48);
    assert.equal(phases[0], 0);
    assert.equal(phases[24], Math.PI);
    for (let k: number = 1; k < 24; ++k) {
      assert.equal(phases[48 - k], TURN - phases[k]!);
      assert.ok(phases[k]! > phases[k - 1]!);
    }
    const frontCount: number = phases.filter(
      (phi: number): boolean => phi <= Math.PI / 3 || phi >= TURN - Math.PI / 3,
    ).length;
    const backCount: number = phases.filter(
      (phi: number): boolean =>
        phi >= (2 * Math.PI) / 3 && phi <= (4 * Math.PI) / 3,
    ).length;
    assert.ok(
      frontCount > 2 * backCount,
      `expected anterior window to carry >2x the phase count of the back, got ${frontCount} vs ${backCount}`,
    );
  });

  test("preserves exact 0 and pi meridians under asymmetric phase windows", (): void => {
    const halfWeighted: number[] = resampleConstructionFacePhases(
      [0, 1, 2, 3],
      TURN,
      32,
      [{ start: 0, end: Math.PI, weight: 2 }],
    );
    assert.equal(halfWeighted.length, 32);
    assert.equal(halfWeighted[0], 0);
    assert.equal(halfWeighted[16], Math.PI);
    for (let k: number = 1; k < halfWeighted.length; ++k)
      assert.ok(halfWeighted[k]! > halfWeighted[k - 1]!);

    const quarterWeighted: number[] = resampleConstructionFacePhases(
      [0, 1, 2, 3],
      TURN,
      32,
      [{ start: 0, end: Math.PI / 2, weight: 3 }],
    );
    assert.equal(quarterWeighted.length, 32);
    assert.equal(quarterWeighted[0], 0);
    assert.equal(quarterWeighted[16], Math.PI);
    const q1Count: number = quarterWeighted.filter(
      (phi: number): boolean => phi >= 0 && phi < Math.PI / 2,
    ).length;
    const q2Count: number = quarterWeighted.filter(
      (phi: number): boolean => phi >= Math.PI / 2 && phi < Math.PI,
    ).length;
    assert.ok(
      q1Count > q2Count,
      `expected weighted first quadrant to carry more phases (${q1Count} > ${q2Count})`,
    );
    for (let k: number = 0; k < quarterWeighted.length; ++k) {
      const next: number =
        k + 1 < quarterWeighted.length
          ? quarterWeighted[k + 1]!
          : quarterWeighted[0]! + TURN;
      assert.ok(next - quarterWeighted[k]! < Math.PI);
    }
  });

  test("bounds every consecutive periodic gap strictly below half a period even under extreme weights", (): void => {
    const phases: number[] = resampleConstructionFacePhases(
      [0, 1, 2, 3],
      TURN,
      12,
      [{ start: 0, end: 0.2, weight: 500 }],
    );
    assert.equal(phases.length, 12);
    for (let k: number = 0; k < phases.length; ++k) {
      const next: number =
        k + 1 < phases.length ? phases[k + 1]! : phases[0]! + TURN;
      const gap: number = next - phases[k]!;
      assert.ok(gap > 0, "phases strictly increasing");
      assert.ok(
        gap < Math.PI,
        `consecutive gap ${gap} must stay below half-period pi`,
      );
    }
  });

  test("preserves exact endpoints on non-periodic faces", (): void => {
    const phases: number[] = resampleConstructionFacePhases(
      [-0.5, 0, 0.5, 1.25],
      undefined,
      12,
    );
    assert.equal(phases.length, 12);
    assert.equal(phases[0], -0.5);
    assert.equal(phases[11], 1.25);
    for (let k: number = 1; k < phases.length; ++k)
      assert.ok(phases[k]! > phases[k - 1]!);
  });
});
