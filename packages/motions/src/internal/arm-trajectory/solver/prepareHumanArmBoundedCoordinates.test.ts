import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmBoundedCoordinates } from "./prepareHumanArmBoundedCoordinates";

test("retains the free-slot positions when unbounded coordinates are omitted", () => {
  const box = { bounds: [[], [null, [-8, 6], null, [-2, 9]]] } satisfies
    Parameters<typeof prepareHumanArmBoundedCoordinates>[0];

  assert.deepEqual(prepareHumanArmBoundedCoordinates(box, 1, [3, 0, 5, 1]), [
    { d: 3, f: 0, low: -2, high: 9 },
    { d: 1, f: 3, low: -8, high: 6 },
  ]);
});
