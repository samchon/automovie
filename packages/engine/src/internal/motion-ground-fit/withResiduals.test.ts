import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { withResiduals } from "./withResiduals";

describe("withResiduals", () => {
  test("reports ground height minus placed height per contact, in order", () => {
    const placement = { translation: { x: 1, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
    const plane = { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 }, slope: { x: 0, z: 0 } };
    const ground = { height: (x: number): number => x };
    const fit = withResiduals(placement, plane, ground, [{ x: 0, y: 0, z: 0 }, { x: 2, y: 1, z: 3 }]);
    assert.equal(fit.placement, placement);
    assert.equal(fit.plane, plane);
    assert.deepEqual(fit.residuals, [1 - 0.5, 3 - 1.5]);
  });
});
