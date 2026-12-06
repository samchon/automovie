import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vehiclePrepareTracked } from "./vehiclePrepareTracked";

describe("vehiclePrepareTracked", () => {
  test("runs both belts at the path speed on a straight", () => {
    assert.deepEqual(vehiclePrepareTracked({ track: 2 })({ speed: 3, curvature: 0 }), { left: 3, right: 3 });
  });

  test("splits the belts by v κ track on a curve and scales them for slip", () => {
    const belts = vehiclePrepareTracked({ track: 2, slip: 0.5 })({ speed: 4, curvature: 0.25 });
    assert.equal(belts.right - belts.left, 2 * (4 * 0.25 * 2));
    assert.equal(belts.left + belts.right, 2 * 2 * 4);
  });

  test("turns in place at the authored yaw rate with opposite belts", () => {
    const belts = vehiclePrepareTracked({ track: 2 })({ speed: 0, curvature: 5, yaw: 90 });
    assert.ok(nclose(belts.right, Math.PI / 2, 1e-15));
    assert.equal(belts.left, -belts.right);
  });
});
