import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidTraceLawArc } from "./solidTraceLawArc";

describe("solidTraceLawArc", () => {
  const n: number = 16;
  const circle = Array.from({ length: n }, (_: unknown, k: number): [number, number, number] => {
    const a: number = (2 * Math.PI * k) / n;
    return [3 * Math.cos(a), 3 * Math.sin(a), 0];
  });
  const law = solidTraceLawArc(circle);

  test("vanishes at each sample, where the spline interpolates the curve", () => {
    for (let k: number = 0; k < n; k++) {
      const t: number = (2 * Math.PI * k) / n;
      assert(Math.abs(law.g(circle[k]!, 0, t)) < 1e-9);
    }
  });

  test("is periodic in its parameter", () => {
    const p: [number, number, number] = [1, 2, 0.5];
    assert(Math.abs(law.g(p, 0, 0.3) - law.g(p, 0, 0.3 + 2 * Math.PI)) < 1e-9);
  });

  test("differentiates g in t consistently with a central difference", () => {
    const p: [number, number, number] = [3.2, 0.4, 0.1];
    const h: number = 1e-6;
    for (const t of [0.1, 1.3, 4]) {
      const numeric: number = (law.g(p, 0, t + h) - law.g(p, 0, t - h)) / (2 * h);
      assert(Math.abs(law.gt(p, t) - numeric) < 1e-5);
    }
  });

  test("reads the arc law's gradient as the curve's tangent", () => {
    const [gp, gphi] = law.grad(0);
    assert.equal(gphi, 0);
    // The circle's tangent at its first sample points along +Y.
    assert(Math.abs(gp[0]) < 1e-9 && gp[1] > 0 && Math.abs(gp[2]) < 1e-12);
    assert.equal(law.angle([1, 2, 3]), 0);
  });
});
