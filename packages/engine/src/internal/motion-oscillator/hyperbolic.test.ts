import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hyperbolic } from "./hyperbolic";

describe("hyperbolic", () => {
  test("gives √(ζ² − 1)", () => {
    assert.equal(hyperbolic(1.25), 0.75);
    assert.equal(hyperbolic(1), 0);
    assert.equal(hyperbolic(17 / 8), 15 / 8);
  });

  test("stays finite where ζ² overflows", () => {
    assert.equal(hyperbolic(1e200), 1e200);
  });
});
