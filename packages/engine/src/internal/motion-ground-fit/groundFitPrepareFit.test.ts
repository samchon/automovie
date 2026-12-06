import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { groundFitPrepareFit } from "./groundFitPrepareFit";

describe("groundFitPrepareFit", () => {
  test("leaves no residual for contacts set on a matching tilted plane", () => {
    const ground = { height: (x: number, z: number): number => 0.2 * x + 0.1 * z };
    const read = groundFitPrepareFit({ contacts: [{ x: -1, y: 0, z: -1 }, { x: 1, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }], ground });
    const fit = read({ translation: { x: 0, y: 5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } });
    assert.ok(fit.success);
    if (!fit.success) return;
    for (const r of fit.value.residuals) assert.ok(Math.abs(r) < 1e-12);
    assert.ok(Math.abs(fit.value.plane.slope.x - 0.2) < 1e-12 && Math.abs(fit.value.plane.slope.z - 0.1) < 1e-12);
  });
});
