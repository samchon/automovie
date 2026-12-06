import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hammerHandgunActions } from "./hammerHandgunActions";

test("turns the spur's arc into the hammer's angle, s = r·θ about a 45 mm spur", (): void => {
  assert.ok(Math.abs(hammerHandgunActions((0.045 * Math.PI) / 2) - 90) <= 1e-12);
  assert.ok(Math.abs(hammerHandgunActions(0.045) - 180 / Math.PI) <= 1e-12);
  assert.equal(hammerHandgunActions(0), 0);
});
