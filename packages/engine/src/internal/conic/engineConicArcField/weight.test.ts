import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { weight } from "./weight";

test("maps a shoulder r to the rational middle weight r / (1 - r)", (): void => {
  assert.equal(weight(NUMBER, 0.5), 1);
  assert.equal(weight(NUMBER, 0.75), 3);
  // The ellipse shoulder sqrt 2 - 1 gives the circle's quarter weight cos 45 degrees.
  assert.ok(Math.abs(weight(NUMBER, Math.SQRT2 - 1) - Math.SQRT1_2) < 1e-15);
});
