import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tangentQuadrupedBarrel } from "./tangentQuadrupedBarrel";

describe("tangentQuadrupedBarrel", (): void => {
  test("touches a circle at the point's angle less acos((r + by) / distance)", (): void => {
    // The point (2, 0) sees the circle of radius 1 + 0 grown to 1 tangent at ±60°.
    const angle: number = tangentQuadrupedBarrel({ halfWidth: 1, halfDepth: 1 }, { across: 2, along: 0 }, 0, 1);
    assert.ok(Math.abs(angle - Math.PI / 3) < 1e-14);
    const other: number = tangentQuadrupedBarrel({ halfWidth: 1, halfDepth: 1 }, { across: 2, along: 0 }, 0, -1);
    assert.ok(Math.abs(other + Math.PI / 3) < 1e-14);
  });

  test("returns a tangent line of the oval's parallel curve through the point", (): void => {
    const a: number = 0.3;
    const b: number = 0.45;
    const by: number = 0.02;
    const point = { across: 0.6, along: -0.2 };
    const t: number = tangentQuadrupedBarrel({ halfWidth: a, halfDepth: b }, point, by, -0.3);
    const c: number = Math.cos(t);
    const s: number = Math.sin(t);
    assert.ok(Math.abs(b * c * point.across + a * s * point.along - a * b - by * Math.hypot(b * c, a * s)) < 1e-15);
  });
});
