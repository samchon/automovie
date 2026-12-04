import { AutoMovieEnginePhysicalStepPlanner as Planner } from "@automovie/engine";

import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";

describe("plan", () => {
  const cases: readonly [string, number, number, number, Planner.IResult][] = [
    ["starts at the first cadence and includes the final boundary", 0, 30, 10, { steps: 30, snapshots: [10, 20, 30] }],
    ["omits a trailing partial cadence", 0, 25, 10, { steps: 25, snapshots: [10, 20] }],
    ["allows a run shorter than one cadence", 0, 5, 10, { steps: 5, snapshots: [] }],
    ["starts strictly after a resumed snapshot", 20, 30, 10, { steps: 10, snapshots: [30] }],
    ["can snapshot every remaining step", 28, 30, 1, { steps: 2, snapshots: [29, 30] }],
    ["has no more work when already complete", 30, 30, 10, { steps: 0, snapshots: [] }],
  ];

  for (const [title, start, end, cadence, expected] of cases)
    it(title, () => {
      assert.deepEqual(Planner.plan(start, end, cadence), expected);
    });
});
