import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vehiclePrepareTow } from "./vehiclePrepareTow";

describe("vehiclePrepareTow", () => {
  const DEG: number = Math.PI / 180;

  test("reads the authored hitch angle at zero distance", () => {
    assert.ok(nclose(vehiclePrepareTow({ angle: 25, curvature: 0.1, drawbar: 3 })(0), 25, 1e-12));
  });

  test("straightens on a straight as tan(γ/2) = tan(γ₀/2) e^(−s/d)", () => {
    const tow = vehiclePrepareTow({ angle: 40, curvature: 0, drawbar: 2 });
    for (const s of [1, 5])
      assert.ok(nclose(tow(s), (2 * Math.atan(Math.tan(20 * DEG) * Math.exp(-s / 2))) / DEG, 1e-10));
  });

  test("holds the steady arc angle asin(κd)", () => {
    const steady: number = Math.asin(0.3) / DEG;
    const tow = vehiclePrepareTow({ angle: steady, curvature: 0.1, drawbar: 3 });
    assert.ok(nclose(tow(50), steady, 1e-9));
  });
});
