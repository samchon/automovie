import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanVerdictSurface } from "./humanVerdictSurface";

describe("humanVerdictSurface", () => {
  test("finds a surface in a bare height or a water record that names one, and none otherwise", () => {
    assert.equal(humanVerdictSurface(0), true);
    assert.equal(humanVerdictSurface({ surface: 1.2 }), true);
    assert.equal(humanVerdictSurface({ density: 1000 }), false);
    assert.equal(humanVerdictSurface(undefined), false);
  });
});
