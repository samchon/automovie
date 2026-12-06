import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vehiclePrepareLean } from "./vehiclePrepareLean";

describe("vehiclePrepareLean", () => {
  const g: number = 9.80665;
  const DEG: number = Math.PI / 180;

  test("leans 45° when v²κ equals g on a knife-edge tyre", () => {
    assert.ok(nclose(vehiclePrepareLean(undefined)({ speed: Math.sqrt(g), curvature: 1 }), 45, 1e-12));
    assert.equal(Object.is(vehiclePrepareLean(undefined)({ speed: 0, curvature: 1 }), 0), true);
  });

  test("adds asin(crown sin φ / (height − crown)) for a round tyre", () => {
    const lean = vehiclePrepareLean({ height: 0.6, crown: 0.1 });
    const knife: number = Math.PI / 4;
    assert.ok(nclose(lean({ speed: Math.sqrt(g), curvature: 1 }), (knife + Math.asin((0.1 * Math.sin(knife)) / 0.5)) / DEG, 1e-12));
    assert.ok(nclose(vehiclePrepareLean({ height: 0.6, crown: 0 })({ speed: 3, curvature: 0.2 }), vehiclePrepareLean(undefined)({ speed: 3, curvature: 0.2 }), 1e-12));
  });
});
