import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fromStation } from "./fromStation";
import { multiplyJet } from "./multiplyJet";

test("places the station value and derivatives in the s slots with the phase held", (): void => {
  assert.deepEqual(fromStation([3, 0.5, -2]), [3, 0.5, 0, -2, 0, 0]);
  // (x^2)'' = 2(x'^2 + x x'') confirms the second station derivative's slot.
  const x = fromStation([3, 0.5, -2]);
  assert.deepEqual(multiplyJet(x, x), [9, 3, 0, 2 * (0.25 + 3 * -2), 0, 0]);
});
