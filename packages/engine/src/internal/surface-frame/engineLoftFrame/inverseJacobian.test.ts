import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { inverseJacobian } from "./inverseJacobian";

test("leaves a vector unchanged at zero rotation and along the axis", () => {
  assert.deepEqual(inverseJacobian([0, 0, 0], [1, -2, 3]), [1, -2, 3]);
  // p × x = 0 when x is parallel to p.
  assert.deepEqual(inverseJacobian([0, 0, 1], [0, 0, 5]), [0, 0, 5]);
});

test("matches Jr⁻¹ about +Z: (θ/2)cot(θ/2) in the plane and θ/2 across it", () => {
  // For p = (0, 0, θ) and x = +X: x + (p × x)/2 + c p × (p × x)
  // = (1 − cθ², θ/2, 0) = ((θ/2)cot(θ/2), θ/2, 0); at θ = π/2 both are π/4.
  const r: [number, number, number] = inverseJacobian([0, 0, Math.PI / 2], [1, 0, 0]);
  assert.ok(Math.abs(r[0] - Math.PI / 4) < 1e-15);
  assert.ok(Math.abs(r[1] - Math.PI / 4) < 1e-15);
  assert.equal(r[2], 0);
});

test("uses the series below 1e-4 rad, continuous with the closed form", () => {
  const theta: number = 9.999e-5;
  const r: [number, number, number] = inverseJacobian([0, 0, theta], [1, 0, 0]);
  const exact: number = (theta / 2) / Math.tan(theta / 2);
  assert.ok(Math.abs(r[0] - exact) < 1e-15);
  assert.ok(Math.abs(r[1] - theta / 2) < 1e-18);
});
