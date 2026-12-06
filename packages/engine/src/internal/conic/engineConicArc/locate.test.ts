import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { locate } from "./locate";

// The ellipse x^2/a^2 + y^2/b^2 = 1 in polar form, with its first and second phase derivatives.
function ellipse(a: number, b: number, phi: number): [number, number, number] {
  const jet = ConstructionConicFieldOracle.ellipse([a, 0, 0], [b, 0, 0], phi);
  return [jet[0], jet[2], jet[5]];
}
function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${label}: ${actual} vs ${expected}`);
}
const E: number = Math.SQRT2 - 1;

test("refuses a phase outside the quarter", (): void => {
  assert.equal(locate(3, 2, E, -0.01), null);
});

test("locates ellipse rays with their polar jet, tangent and curvature", (): void => {
  const [a, b] = [3, 2];
  for (const phi of [0, 0.3, Math.atan2(2, 3), 1.1, Math.PI / 2]) {
    const ray = locate(a, b, E, phi)!;
    const [r, r1, r2] = ellipse(a, b, phi);
    near(ray.radial[0], r, 1e-14, `r ${phi}`);
    near(ray.radial[1], r1, 1e-12, `r' ${phi}`);
    near(ray.radial[2], r2, 1e-11, `r'' ${phi}`);
    near(Math.atan2(ray.point[1], ray.point[0]), phi, 1e-14, `angle ${phi}`);
    const [x, y] = ray.point;
    // Ellipse curvature at (x, y): 1 / (a^2 b^2 (x^2/a^4 + y^2/b^4)^(3/2)).
    const kappa: number = 1 / (a * a * b * b * ((x * x) / a ** 4 + (y * y) / b ** 4) ** 1.5);
    near(ray.logCurvature, Math.log(kappa), 1e-13, `curvature ${phi}`);
    near(Math.hypot(...ray.tangent), 1, 1e-15, `tangent ${phi}`);
    // The last end reads the reversed quarter from its first end.
    assert.equal(ray.position, phi === 0 || phi === Math.PI / 2 ? "first" : "interior");
    assert.equal(ray.reverse, a * Math.sin(phi) > b * Math.cos(phi) || phi === Math.PI / 2);
  }
});
