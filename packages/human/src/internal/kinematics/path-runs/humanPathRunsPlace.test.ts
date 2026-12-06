import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPathRunsPlace } from "./humanPathRunsPlace";

describe("humanPathRunsPlace", () => {
  test("extends the nearest end run and keeps the normalized place in it", () => {
    const runs: number[] = [0, 8, 12];
    assert.deepEqual(humanPathRunsPlace(-2, runs), { run: 0, tau: -0.25 });
    assert.deepEqual(humanPathRunsPlace(8, runs), { run: 0, tau: 1 });
    assert.deepEqual(humanPathRunsPlace(10, runs), { run: 1, tau: 0.5 });
    assert.deepEqual(humanPathRunsPlace(14, runs), { run: 1, tau: 1.5 });
  });

  test("refuses fewer than two run ends", () => {
    assert.throws(() => humanPathRunsPlace(2, [0]), /two run ends/);
  });
});
