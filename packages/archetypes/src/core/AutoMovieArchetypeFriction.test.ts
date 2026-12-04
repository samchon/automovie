import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFriction as Friction } from "../index";

describe("Friction coefficient", (): void => {
  test("preserves a scalar and reduces a band to its midpoint", (): void => {
    assert.equal(Friction.value(0.4), 0.4);
    assert.ok(Math.abs(Friction.value({ minimum: 0.2, maximum: 0.4 }) - 0.3) <= 1e-12);
  });
});
