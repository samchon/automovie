import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vehiclePrepareFork } from "./vehiclePrepareFork";

describe("vehiclePrepareFork", () => {
  const DEG: number = Math.PI / 180;

  test("steers atan(L κ) upright with a vertical fork", () => {
    assert.ok(nclose(vehiclePrepareFork({ wheelbase: 1, caster: 0 })({ curvature: 0.5 }), Math.atan(0.5) / DEG, 1e-12));
  });

  test("divides by cos(caster) and multiplies by cos(lean)", () => {
    const fork = vehiclePrepareFork({ wheelbase: 1, caster: 60 });
    assert.ok(nclose(fork({ curvature: 0.5 }), Math.atan(1) / DEG, 1e-12));
    assert.ok(nclose(fork({ curvature: 0.5, lean: 60 }), Math.atan(0.5) / DEG, 1e-12));
  });
});
