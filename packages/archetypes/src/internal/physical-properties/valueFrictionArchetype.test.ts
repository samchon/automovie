import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { valueFrictionArchetype } from "./valueFrictionArchetype";

test("keeps a single coefficient and reduces a measured range to its midpoint", (): void => {
  assert.equal(valueFrictionArchetype(0.4), 0.4);
  assert.equal(valueFrictionArchetype(0), 0);
  assert.equal(valueFrictionArchetype({ minimum: 0.25, maximum: 0.75 }), 0.5);
  assert.equal(valueFrictionArchetype({ minimum: 0.6, maximum: 0.6 }), 0.6);
});
