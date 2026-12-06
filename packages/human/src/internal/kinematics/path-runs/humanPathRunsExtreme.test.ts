import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPathRunsExtreme } from "./humanPathRunsExtreme";

describe("humanPathRunsExtreme", () => {
  const samples: Map<number, number> = new Map([[3, 9], [5, -4], [7, 9], [9, -4]]);
  const read = (station: number): number | null => samples.get(station) ?? null;

  test("returns the first greatest or least reading on the grid, skipping absent ones", () => {
    assert.equal(humanPathRunsExtreme(read, 1, 10, 2, 1), 3);
    assert.equal(humanPathRunsExtreme(read, 1, 10, 2, -1), 5);
  });

  test("refuses a window with no reading, a nonpositive step and a reversed window", () => {
    assert.throws(() => humanPathRunsExtreme(read, 2, 8, 2, 1), /no reading/);
    assert.throws(() => humanPathRunsExtreme(read, 1, 10, 0, -1), /positive step/);
    assert.throws(() => humanPathRunsExtreme(read, 10, 1, 2, 1), /ordered window/);
  });
});
