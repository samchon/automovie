import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { interiorGuide } from "./interiorGuide";

// The ellipse x^2/a^2 + y^2/b^2 = 1 in polar form, with its first and second phase derivatives.
function ellipse(a: number, b: number, phi: number): [number, number, number] {
  const jet = ConstructionConicFieldOracle.ellipse([a, 0, 0], [b, 0, 0], phi);
  return [jet[0], jet[2], jet[5]];
}
function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${label}: ${actual} vs ${expected}`);
}

test("reads the ellipse's polar radius and phase derivatives at a normalized interior point", (): void => {
  // a = 3, b = 2 normalize by 3 to A = 1, B = 2/3.
  const [A, B, w] = [1, 2 / 3, Math.SQRT1_2];
  for (const t of [0.1, 0.5, 0.9]) {
    const s: number = 1 - t;
    const D: number = s * s + 2 * w * t * s + t * t;
    const C: [number, number] = [(A * (s * s + 2 * w * t * s)) / D, (B * (2 * w * t * s + t * t)) / D];
    const guide = interiorGuide(A, B, w, t, 0.5, 3, C);
    const phi: number = Math.atan2(C[1], C[0]);
    const [r, r1, r2] = ellipse(3, 2, phi);
    near(guide.angle, 0.5 + phi, 1e-15, `angle ${t}`);
    near(guide.value, r, 1e-14, `value ${t}`);
    near(guide.slope, r1, 1e-12, `slope ${t}`);
    near(guide.curvature, r2, 1e-11, `curvature ${t}`);
  }
});
