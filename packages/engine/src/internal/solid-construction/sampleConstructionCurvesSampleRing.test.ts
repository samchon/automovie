import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sampleConstructionCurvesSampleRing } from "./sampleConstructionCurvesSampleRing";

describe("sampleConstructionCurvesSampleRing", () => {
  // A 1 m cylinder in kernel millimetres.
  const at = (u: number, v: number): [number, number, number] => [1000 * Math.cos(v), 1000 * Math.sin(v), u];
  const jet = (u: number, v: number): IAutoMovieSolidSurface.IJet => ({
    p: at(u, v),
    u: [0, 0, 1],
    v: [-1000 * Math.sin(v), 1000 * Math.cos(v), 0],
    uu: [0, 0, 0],
    uv: [0, 0, 0],
    vv: [-1000 * Math.cos(v), -1000 * Math.sin(v), 0],
  });

  test("samples uniform phases with exact quarters, in metres", () => {
    const ring: Float64Array = new Float64Array(12);
    sampleConstructionCurvesSampleRing({ name: "cylinder", orientation: 1, jet }, 500, ring);
    const expected: number[] = [1, 0, 0.5, 0, 1, 0.5, -1, 0, 0.5, 0, -1, 0.5];
    ring.forEach((x: number, k: number): void => assert.ok(Math.abs(x - expected[k]!) < 1e-15, `${k}: ${x}`));
    // The second sample's phase is exactly pi / 2.
    assert.equal(ring[3], (1000 * Math.cos(Math.PI / 2)) / 1000);
  });

  test("reads through the surface's point reader when it has one", () => {
    const ring: Float64Array = new Float64Array(3);
    sampleConstructionCurvesSampleRing(
      { name: "tip", orientation: 1, jet, point: (u: number): [number, number, number] => [0, 0, u] },
      2000,
      ring,
    );
    assert.deepEqual([...ring], [0, 0, 2]);
  });
});
