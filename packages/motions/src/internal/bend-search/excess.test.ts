import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { excess } from "./excess";

test("counts only a positive overrun as excess", () => {
  assert.deepEqual([-1, 0, 1e-12, 5].map(excess), [false, false, true, true]);
});
