import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { swingConeAngle } from "./swingConeAngle";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";

describe("swingConeAngle", () => {
  test("reads a single axis's swing as its own angle", () => {
    assert.equal(swingConeAngle(180, 0), 180);
    assert.ok(Math.abs(swingConeAngle(120, 0) - 120) <= 1e-12);
    assert.ok(Math.abs(swingConeAngle(0, -90) - 90) <= 1e-12);
  });

  test("combines orthogonal axes as 2·acos(cos(f/2)·cos(a/2))", () => {
    // cos 45° · cos 45° = 1/2, so the cone is 2 · 60° = 120°.
    assert.ok(Math.abs(swingConeAngle(90, 90) - 120) <= 1e-12);
    assert.equal(swingConeAngle(180, 180), 180);
    assert.ok(swingConeAngle(120, 45) > 120);
  });
});


test("computes the angle of composed orthogonal swings", (): void => {
  assert.equal(
    nclose(swingConeAngle(90, 0), 90, 1e-12),
    true,
    "one axis",
  );
  assert.equal(
    nclose(swingConeAngle(90, 90), 120, 1e-12),
    true,
    "both axes",
  );
  assert.deepEqual(
    swingConeAngle(0, 0),
    0,
    "no swing",
  );
});
