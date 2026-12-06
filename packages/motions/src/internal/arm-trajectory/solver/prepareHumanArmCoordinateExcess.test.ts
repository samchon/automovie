import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmCoordinateExcess } from "./prepareHumanArmCoordinateExcess";

test("reports signed range margins and admits the return arm's larger swing", () => {
  const read = prepareHumanArmCoordinateExcess(
    {
      free: [[2, 4, 3]],
      bounds: [[null, null, [-4, 6], null, [0, 8]]],
      rest: [[0, 120]],
      back: [[130, 0]],
    },
    0,
  );
  assert.deepEqual(read([0, 135, -5, 999, 8]), [
    { value: 1, what: "coordinate 2 out of its range" },
    { value: 0, what: "coordinate 4 out of its range" },
    { value: 5, what: "the swing out of its chart" },
  ]);
  assert.deepEqual(read([130, 0, 0, 999, 4]).map(({ value }) => value), [-4, -4, 0]);
});
