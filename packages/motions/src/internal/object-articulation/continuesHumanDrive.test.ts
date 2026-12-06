import type { IAutoMovieMotionHumanPerformanceState, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { continuesHumanDrive } from "./continuesHumanDrive";

/** The identity placement. */
const AT: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A driven span ending at `end`. */
function drive(end: number): IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan {
  return { start: 0, end, frame: (): IAutoMovieRigidTransform => AT };
}

/** A grip on the prop over [start, end). */
function grip(
  start: number,
  end: number,
  retained: boolean,
): IAutoMovieMotionHumanPerformanceState.IGrip {
  return { subject: "lever", side: "right", start, end, ...(retained ? { retained: true as const } : {}) };
}

describe("continuesHumanDrive", () => {
  test("lets a retained hand that holds across the drive's stop take the prop", () => {
    assert.equal(continuesHumanDrive(grip(1, 3, true), drive(2)), true);
  });

  test("refuses a hand that is not retained", () => {
    assert.equal(continuesHumanDrive(grip(1, 3, false), drive(2)), false);
  });

  test("refuses a grip that starts at or after the stop or ends at or before it", () => {
    assert.equal(continuesHumanDrive(grip(2, 3, true), drive(2)), false);
    assert.equal(continuesHumanDrive(grip(1, 2, true), drive(2)), false);
  });
});
