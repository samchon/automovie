import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bisectGripExterior } from "./bisectGripExterior";

test("keeps the endpoint outside the solid within 24 halvings of the bracket", () => {
  const surface: number = 0.0123;
  const sunk = (opening: number): boolean => opening < surface;
  const found: number = bisectGripExterior(sunk, 0, 0.05);
  assert.equal(sunk(found), false);
  assert.ok(found - surface >= 0 && found - surface <= 0.05 / 2 ** 24);
  // A bracket given high to low converges the same way.
  const reversed: number = bisectGripExterior((o: number): boolean => o > surface, 0.05, 0);
  assert.ok(surface - reversed >= 0 && surface - reversed <= 0.05 / 2 ** 24);
});
