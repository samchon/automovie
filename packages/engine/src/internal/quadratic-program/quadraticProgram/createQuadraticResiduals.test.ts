import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { QuadraticData } from "./QuadraticData";
import { createQuadraticResiduals } from "./createQuadraticResiduals";

describe("createQuadraticResiduals", () => {
  test("sizes compensated pairs at twice and plain residuals at once", () => {
    const residuals = createQuadraticResiduals({ n: 3, m: 2 } as QuadraticData);
    assert.equal(residuals.gradient.length, 6);
    assert.equal(residuals.constraints.length, 4);
    assert.equal(residuals.rx.length, 3);
    assert.equal(residuals.rz.length, 2);
    assert.equal(residuals.px.length, 3);
    assert.equal(residuals.dots.length, 8);
    assert.equal(residuals.metrics.length, 8);
    assert.ok(residuals.gradient.every((value: number) => value === 0));
  });
});
