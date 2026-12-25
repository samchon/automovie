import { SWEEP_GUIDE_DIRECTIONS } from "./SWEEP_GUIDE_DIRECTIONS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareGuideCorrection } from "./prepareGuideCorrection";
import type {
  IAutoMovieCompileSweepGuideOutput,
} from "../../geometry/sweep/IAutoMovieCompileSweepGuideOutput";

/** A guide at `angle` whose radius is `radius(u)`. */
function guide(
  angle: number,
  radius: (u: number) => number,
): IAutoMovieCompileSweepGuideOutput {
  return { angle, radius };
}

describe("prepareGuideCorrection", () => {
  test("keeps a row that already meets its guides", () => {
    const base: Float64Array = new Float64Array(SWEEP_GUIDE_DIRECTIONS).fill(0.4);
    const correct: (base: Float64Array, u: number) => Float64Array =
      prepareGuideCorrection([
      guide(0, (): number => 0.4),
      guide(2, (): number => 0.4),
      guide(4, (): number => 0.4),
    ]);
    assert.deepEqual([...correct(base, 0.5)], [...base]);
  });

  test("shifts every direction by an equal guide excess", () => {
    // Every guide reads 0.1 above the row, so the periodic correction is the
    // constant 0.1 round the turn.
    const base: Float64Array = new Float64Array(SWEEP_GUIDE_DIRECTIONS).fill(1);
    const correct: (base: Float64Array, u: number) => Float64Array =
      prepareGuideCorrection([
      guide(1, (): number => 1.1),
      guide(3, (): number => 1.1),
      guide(5, (): number => 1.1),
    ]);
    const out: Float64Array = correct(base, 0.3);
    for (const d of [0, 100, 511])
      assert.ok(Math.abs(out[d]! - 1.1) <= 1e-12, `${d}: ${out[d]}`);
  });

  test("reads each guide's radius at the row's u", () => {
    const reads: number[] = [];
    const correct: (base: Float64Array, u: number) => Float64Array =
      prepareGuideCorrection([
      guide(0, (u: number): number => {
        reads.push(u);
        return 1;
      }),
      guide(Math.PI, (): number => 1),
    ]);
    correct(new Float64Array(SWEEP_GUIDE_DIRECTIONS).fill(1), 0.25);
    correct(new Float64Array(SWEEP_GUIDE_DIRECTIONS).fill(1), 0.75);
    assert.deepEqual(reads, [0.25, 0.75]);
  });

  test("refuses guides that make the radius vanish", () => {
    // The row is 1 at the two guides and 0.2 elsewhere; guides of 0.1 pull the
    // whole turn down by 0.9.
    const base: Float64Array = new Float64Array(SWEEP_GUIDE_DIRECTIONS).fill(0.2);
    base[0] = 1;
    base[256] = 1;
    const correct: (base: Float64Array, u: number) => Float64Array =
      prepareGuideCorrection([
      guide(0, (): number => 0.1),
      guide(Math.PI, (): number => 0.1),
    ]);
    assert.throws(
      () => correct(base, 0.5),
      /^Error: sweep guides make the section's radius vanish at u = 0.5$/,
    );
  });
});
