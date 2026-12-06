import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { curvatureProduct } from "./curvatureProduct";

test("multiplies a log curvature by signed factors", (): void => {
  assert.ok(Math.abs(curvatureProduct(Math.log(2), 3, -4) + 24) < 1e-13);
  assert.ok(Math.abs(curvatureProduct(Math.log(0.5), -6) + 3) < 1e-15);
  assert.equal(curvatureProduct(Math.log(2), 0, 5), 0);
  assert.equal(curvatureProduct(Math.log(2), 5, 0), 0);
});

test("stays finite where the curvature alone would overflow", (): void => {
  // e^800 overflows; times 1e-300 squared it is e^800 * 1e-600 ~ 2.7e-253.
  const value: number = curvatureProduct(800, 1e-300, 1e-300);
  assert.ok(Math.abs(value / Math.exp(800 - 600 * Math.LN10) - 1) < 1e-12);
});
