import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cornerQuadrupedBarrel } from "./cornerQuadrupedBarrel";

describe("cornerQuadrupedBarrel", (): void => {
  test("meets a circle's two tangents at the grown radius over the half-angle's cosine", (): void => {
    const corner = cornerQuadrupedBarrel({ halfWidth: 1, halfDepth: 1 }, 0, Math.PI / 2, 0.5);
    assert.ok(Math.abs(corner.across - 1.5) < 1e-15);
    assert.ok(Math.abs(corner.along - 1.5) < 1e-15);
  });

  test("lies on both tangent lines of the oval's parallel curve", (): void => {
    const a: number = 0.3;
    const b: number = 0.45;
    const by: number = 0.01;
    const corner = cornerQuadrupedBarrel({ halfWidth: a, halfDepth: b }, 0.2, 1.1, by);
    for (const t of [0.2, 1.1]) {
      const c: number = Math.cos(t);
      const s: number = Math.sin(t);
      const support: number = a * b + by * Math.hypot(b * c, a * s);
      assert.ok(Math.abs(b * c * corner.across + a * s * corner.along - support) < 1e-15);
    }
  });
});
