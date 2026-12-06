import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { primal } from "./primal";

test("keeps only the values of station jets", (): void => {
  assert.deepEqual(
    primal({
      points: [[[3, 1, 0, 2, 0, 0], [0, 4, 0, 0, 0, 0]]],
      tangents: [[[0, 5, 0, 0, 0, 0], [1, 0, 0, 6, 0, 0]]],
      shoulders: [[0.4, 7, 0, 8, 0, 0]],
    }),
    { points: [[3, 0]], tangents: [[0, 1]], shoulders: [0.4] },
  );
});
