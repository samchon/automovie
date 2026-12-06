import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ICarrySolidBlendRailChart } from "./ICarrySolidBlendRailChart";
import { roundedTangent } from "./roundedTangent";

describe("roundedTangent", () => {
  // The rail (c, sin c) with its exact derivatives; its jerk is (0, -cos c).
  const rail = (speed: number): ICarrySolidBlendRailChart =>
    ({
      at: (c: number) => ({ p: [speed * c, Math.sin(c)], d1: [speed, Math.cos(c)], d2: [0, -Math.sin(c)] }),
      jerk: (c: number) => [0, -Math.cos(c)],
    }) as unknown as ICarrySolidBlendRailChart;
  const step: number = Math.PI / 2;

  test("refuses a rail that stops at a knot", () => {
    const stopped = {
      at: () => ({ p: [0, 0], d1: [0, 0], d2: [0, 0] }),
      jerk: () => [0, 0],
    } as unknown as ICarrySolidBlendRailChart;
    assert.equal(roundedTangent(stopped, 4, 1), null);
  });

  test("keeps the exact tangent value at every knot", () => {
    const tangent = roundedTangent(rail(1), 4, 1)!;
    for (let i = 0; i < 4; i++) {
      const at = tangent(i * step);
      assert.ok(Math.abs(at.p[0] - 1) < 1e-15 && Math.abs(at.p[1] - Math.cos(i * step)) < 1e-15, `${i}`);
    }
  });

  test("reads the rail's own derivatives outside the rounded intervals", () => {
    const tangent = roundedTangent(rail(1), 4, 1)!;
    // Halfway between knots lies past every width, which is at most a quarter step.
    const c: number = 1.5 * step;
    const actual = tangent(c);
    const expected = [1, Math.cos(c), 0, -Math.sin(c), 0, -Math.cos(c)];
    [...actual.p, ...actual.d1, ...actual.d2].forEach((v, i) =>
      assert.ok(Math.abs(v - expected[i]!) <= 1e-15, `${i}: ${v}`),
    );
  });

  test("reads the same rounding one turn later", () => {
    const tangent = roundedTangent(rail(1), 4, 1)!;
    const c: number = step + 0.01;
    const a = tangent(c);
    const b = tangent(c + 2 * Math.PI);
    [...a.p, ...a.d1, ...a.d2].forEach((v, i) => assert.ok(Math.abs(v - [...b.p, ...b.d1, ...b.d2][i]!) < 1e-12, `${i}`));
  });
});
