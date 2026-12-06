import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionTrajectoryPathRow } from "../geometry/IMotionTrajectoryPathRow";
import { readMotionTrajectoryLegCurvatures } from "./readMotionTrajectoryLegCurvatures";

// The reader consumes only a row's leg index, shape and ground run.
function row(index: number, shape: IMotionTrajectoryPathRow["shape"], run: number): IMotionTrajectoryPathRow {
  return { index, shape, run } as IMotionTrajectoryPathRow;
}

function clothoid(start: number, rate: number): IMotionTrajectoryPathRow["shape"] {
  return { type: "clothoid", start, rate, inserted: false, pieces: [] };
}

describe("readMotionTrajectoryLegCurvatures", () => {
  test("keeps each leg's steepest clothoid curvature at either end", () => {
    const steepest = readMotionTrajectoryLegCurvatures(
      [
        // κ runs 0.2 → −0.3 over 5 m: the far end is steeper.
        row(0, clothoid(0.2, -0.1), 5),
        // A gentler second row on leg 0 leaves its peak.
        row(0, clothoid(-0.1, 0), 2),
        // κ runs −0.4 → 0 over 4 m: the start is steeper.
        row(2, clothoid(-0.4, 0.1), 4),
      ],
      3,
    );
    assert.equal(steepest.length, 3);
    assert.ok(nclose(steepest[0]!, 0.3, 1e-15), `${steepest[0]}`);
    assert.equal(steepest[1], 0);
    assert.equal(steepest[2], 0.4);
  });

  test("reads zero for legs of straights and constant turns", () => {
    assert.deepEqual(
      readMotionTrajectoryLegCurvatures([row(0, { type: "straight" }, 3), row(1, { type: "turn", side: 1, radius: 2 }, 3)], 2),
      [0, 0],
    );
  });
});
