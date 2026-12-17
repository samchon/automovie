import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanClearanceSample } from "./IHumanClearanceSample";
import type { IHumanNeutralShoulderParams } from "./IHumanNeutralShoulderParams";
import { solveHumanShoulderClearanceAngle } from "./solveHumanShoulderClearanceAngle";

const PARAMS: IHumanNeutralShoulderParams = {
  depthBinMm: 10,
  forwardBinMm: 10,
  clearanceGapMm: 4,
  ringPhases: 64,
};

describe("solveHumanShoulderClearanceAngle", () => {
  test("recovers exact arcsin((z + m + gap) / depth) clearance angle and ignores separated AP bands", () => {
    const arm: IHumanClearanceSample[] = [
      { depthMm: 400, forwardMm: 0, reachMm: 36 },
      // Far forward sample (e.g., thumb) must not couple with body at forwardMm = 0.
      { depthMm: 400, forwardMm: 80, reachMm: 150 },
    ];
    const body: IHumanClearanceSample[] = [
      { depthMm: 400, forwardMm: 0, reachMm: 60 },
    ];
    // Required sin(theta) = (60 + 36 + 4) / 400 = 0.25.
    const angle: number = solveHumanShoulderClearanceAngle(arm, body, PARAMS);
    assert.ok(nclose(angle, Math.asin(0.25), 1e-12));
  });

  test("returns zero when arm already clears body and saturates cleanly at pi/2", () => {
    const clearArm: IHumanClearanceSample[] = [
      { depthMm: 300, forwardMm: 0, reachMm: -50 },
    ];
    const body: IHumanClearanceSample[] = [
      { depthMm: 300, forwardMm: 0, reachMm: 20 },
    ];
    assert.strictEqual(
      solveHumanShoulderClearanceAngle(clearArm, body, PARAMS),
      0,
    );

    const deepOverlapArm: IHumanClearanceSample[] = [
      { depthMm: 50, forwardMm: 0, reachMm: 40 },
    ];
    const wideBody: IHumanClearanceSample[] = [
      { depthMm: 50, forwardMm: 0, reachMm: 40 },
    ];
    assert.ok(
      nclose(
        solveHumanShoulderClearanceAngle(deepOverlapArm, wideBody, PARAMS),
        Math.PI / 2,
        1e-12,
      ),
    );
  });

  test("is monotonically non-decreasing in clearanceGapMm and lateral body reach", () => {
    const arm: IHumanClearanceSample[] = [
      { depthMm: 500, forwardMm: 0, reachMm: 30 },
    ];
    let prevGapAngle: number = -1;
    for (const gap of [0, 2, 5, 10, 20]) {
      const angle: number = solveHumanShoulderClearanceAngle(
        arm,
        [{ depthMm: 500, forwardMm: 0, reachMm: 40 }],
        { ...PARAMS, clearanceGapMm: gap },
      );
      assert.ok(angle >= prevGapAngle);
      prevGapAngle = angle;
    }
  });

  test("refuses non-positive bin widths or negative clearance gap", () => {
    for (const invalid of [NaN, Infinity])
      for (const key of ["depthBinMm", "forwardBinMm", "clearanceGapMm"] as const)
        assert.throws(
          (): number => solveHumanShoulderClearanceAngle([], [], {
            ...PARAMS,
            [key]: invalid,
          }),
          /neutral shoulder/u,
        );
    assert.ok(
      throwsError(
        () =>
          solveHumanShoulderClearanceAngle([], [], {
            ...PARAMS,
            depthBinMm: 0,
          }),
        "positive",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          solveHumanShoulderClearanceAngle([], [], {
            ...PARAMS,
            forwardBinMm: -5,
          }),
        "positive",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          solveHumanShoulderClearanceAngle([], [], {
            ...PARAMS,
            clearanceGapMm: -0.1,
          }),
        "non-negative",
      ),
    );
  });
});
