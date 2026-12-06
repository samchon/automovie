import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { panel } from "./panel";

test("integrates polynomials through degree 15 exactly", (): void => {
  // int_0^2 t^7 dt = 32, int_-1^1 t^15 + 3 t^14 dt = 2/5.
  assert.ok(Math.abs(panel((t: number): number => t ** 7, 0, 2) - 32) < 1e-13);
  assert.ok(Math.abs(panel((t: number): number => t ** 15 + 3 * t ** 14, -1, 1) - 0.4) < 1e-15);
});

test("integrates a smooth speed to near machine precision", (): void => {
  assert.ok(Math.abs(panel(Math.cos, 0, Math.PI / 2) - 1) < 1e-14);
  assert.equal(panel(Math.cos, 0.5, 0.5), 0);
});
