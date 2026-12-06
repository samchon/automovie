import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareAlong } from "./prepareAlong";

test("projects a floor point onto the unit direction at the angle from +X toward +Z", () => {
  assert.equal(prepareAlong(0)(3, 4), 3);
  assert.ok(nclose(prepareAlong(Math.PI / 2)(3, 4), 4, 1e-12));
  assert.ok(nclose(prepareAlong(Math.PI / 4)(1, 1), Math.SQRT2, 1e-12));
  assert.ok(nclose(prepareAlong(Math.PI)(3, 4), -3, 1e-12));
});
