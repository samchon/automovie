import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmTrajectoryRanges } from "./prepareHumanArmTrajectoryRanges";

test("keeps authored free slots when emitting rows for bounded coordinates", () => {
  const rows = prepareHumanArmTrajectoryRanges(
    {
      free: [[1, 4, 3]],
      bounds: [[null, null, null, [-4, 6], [-1, 1]]],
      rest: [[0, 0]],
      back: [[0, 0]],
    },
    0,
    (_arm, knot, slot) => 10 * knot + slot,
  )(2, [0, 0, 0, 5, -2], 0.25);

  assert.deepEqual(rows, [
    { key: "b|0|2|4", index: [21], coef: [100], l: 100, u: 300, weight: 0.25 },
    { key: "b|0|2|3", index: [22], coef: [100], l: -900, u: 100, weight: 0.25 },
  ]);
});
