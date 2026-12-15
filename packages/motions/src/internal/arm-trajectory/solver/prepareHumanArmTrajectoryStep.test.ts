import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IHolds } from "../clearance/human-arm-seed/IHolds";
import { HUMAN_ARM_CHART_SCALE } from "../kinematics/HUMAN_ARM_CHART_SCALE";
import { prepareHumanArmTrajectoryStep } from "./prepareHumanArmTrajectoryStep";

type Context = Parameters<typeof prepareHumanArmTrajectoryStep>[0];

const ZERO: number[] = [0, 0, 0];

/** Exact copies and integer steps allow no rounding or change of zero sign. */
function assertCoordinates(actual: number[], expected: number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [d, value] of expected.entries()) {
    assert.ok(nclose(actual[d]!, value, 0));
    if (value === 0) assert.ok(Object.is(actual[d], value));
  }
}

function assertArms(actual: number[][][], expected: number[][][]): void {
  assert.equal(actual.length, expected.length);
  for (const [a, knots] of expected.entries()) {
    assert.equal(actual[a]!.length, knots.length);
    for (const [k, row] of knots.entries()) assertCoordinates(actual[a]![k]!, row);
  }
}

/**
 * Two arms of three coordinates over four closed knots, so knots 1 and 2 are
 * inner. The first arm holds a site at knot 2 and frees coordinates 0 and 1,
 * the second has no site and frees coordinates 0 and 2. Each knot's step lists
 * the first arm's free coordinates, then the second's, four to a knot.
 */
const CONTEXT: Context = {
  n: 4,
  open: false,
  times: [0, 1, 2, 3],
  sites: [
    [
      undefined,
      undefined,
      { point: { x: 0, y: 0, z: 0 }, contact: { x: 0, y: 0, z: 0 }, disc: 0 },
      undefined,
    ],
    [],
  ],
  rest: [ZERO, ZERO],
  back: [ZERO, ZERO],
  free: [
    [0, 1],
    [0, 2],
  ],
  bounds: [
    [null, [-5, 5], null],
    [[0, 10], null, null],
  ],
  offset: [0, 2],
  width: 4,
};

/** Zero coordinates for both arms at every knot. */
function still(): number[][][] {
  return [0, 1].map(() => CONTEXT.times.map(() => [...ZERO]));
}

describe("prepareHumanArmTrajectoryStep", () => {
  const hold: number[] = [2, 2, 2];
  const pinned: IHolds = [undefined, undefined, [hold, [7, 7, 7]]];

  test("keeps the ends and each held site and moves the free coordinates within their bounds", () => {
    const stepped: number[][][] = prepareHumanArmTrajectoryStep(CONTEXT, pinned)(
      still(),
      Float64Array.of(1, 4, -3, 2, 9, 9, 4, -1),
    );
    assertArms(stepped, [
      // Knot 1 moves, its second coordinate capped at 5; knot 2 is the held pose.
      [ZERO, [1, 4, 0], hold, ZERO],
      // No site holds the second arm: both inner knots move, the first
      // coordinate capped at its lower bound.
      [ZERO, [0, 0, 2], [4, 0, -1], ZERO],
    ]);
  });

  test("reads position blocks directly between rate blocks of a knotted solve", (): void => {
    const step: Float64Array = new Float64Array(24).fill(99);
    step.set([1, 4, -3, 2], 0);
    step.set([9, 9, 4, -1], 12);
    const moved: number[][][] = prepareHumanArmTrajectoryStep(CONTEXT, pinned)(still(), step, 3);
    assertArms(moved, [
      [ZERO, [1, 4, 0], hold, ZERO],
      [ZERO, [0, 0, 2], [4, 0, -1], ZERO],
    ]);
  });

  test("moves a site's knot as any other without a held pose", () => {
    const stepped: number[][][] = prepareHumanArmTrajectoryStep(CONTEXT)(
      still(),
      Float64Array.of(0, 0, 0, 0, 1, -7, 0, 0),
    );
    assertCoordinates(stepped[0]![2]!, [1, -5, 0]);
  });

  test("draws a swing beyond the chart's disc back onto it", () => {
    const far: number = 10 * HUMAN_ARM_CHART_SCALE;
    const stepped: number[][][] = prepareHumanArmTrajectoryStep(
      { ...CONTEXT, bounds: [[null, null, null], [null, null, null]] },
      pinned,
    )(still(), Float64Array.of(far, 0, 0, 0, 0, 0, 0, 0));
    assertCoordinates(stepped[0]![1]!, [HUMAN_ARM_CHART_SCALE, 0, 0]);
  });

  test("leaves the iterate it steps from as it was", () => {
    const from: number[][][] = still();
    prepareHumanArmTrajectoryStep(CONTEXT, pinned)(from, Float64Array.of(1, 1, 1, 1, 1, 1, 1, 1));
    assertArms(from, still());
  });
});
