import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { measure } from "../curve/engineCurveLengthQuadrature64/measure";
import { cutParameter } from "./cutParameter";
import { cutPoint } from "./cutPoint";

function countSqrtCalls<T>(run: () => T): { value: T; calls: number } {
  const original: (x: number) => number = Math.sqrt;
  let calls: number = 0;
  Math.sqrt = (x: number): number => {
    ++calls;
    return original(x);
  };
  try {
    return { value: run(), calls };
  } finally {
    Math.sqrt = original;
  }
}

function independentArcLength(
  control: readonly IAutoMovieVector2[],
  end: number,
): number {
  const degree: number = control.length - 1;
  const velocities: IAutoMovieVector2[] = control.slice(1).map((p, i) => ({
    x: degree * (p.x - control[i]!.x),
    y: degree * (p.y - control[i]!.y),
  }));
  return measure(
    [
      {
        domain: { start: 0, end },
        derivative(t: number): [number, number, number] {
          const d: IAutoMovieVector2 = cutPoint(velocities, t);
          return [d.x, d.y, 0];
        },
      },
    ],
    1e-12,
    false,
  ).lengthMm;
}

describe("cutParameter", () => {
  it("resolves arc-length stations on smooth and cusped cubics within 1e-5 garment tolerance using incremental quadrature", () => {
    // Smooth arch Bezier in metres (1 m span).
    const arch: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 0.2, y: 0.8 },
      { x: 0.8, y: 0.9 },
      { x: 1, y: 0 },
    ];
    const archTotal: number = independentArcLength(arch, 1);
    const smoothRun = countSqrtCalls(() => cutParameter(arch, "fraction", 0.37));
    assert.notEqual(smoothRun.value, undefined);
    const smoothLength: number = independentArcLength(arch, smoothRun.value!);
    assert.ok(
      Math.abs(smoothLength - 0.37 * archTotal) <= 1e-5 * archTotal,
      `smooth arch error ${Math.abs(smoothLength - 0.37 * archTotal)} > ${1e-5 * archTotal}`,
    );
    // 1 initial total integration + <=5 incremental Newton steps (24 nodes each) + edge lengths.
    assert.ok(
      smoothRun.calls <= 220,
      `smooth arch took ${smoothRun.calls} speed evaluations (expected <= 220)`,
    );

    // Cubic Bezier with an exact zero-speed cusp at t = 0.5: B'(0.5) = (0, 0).
    // Asking for fraction = 0.52 forces incremental integration on (0.5, 1) without re-crossing the cusp.
    const cusp: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
      { x: 1, y: 0 },
    ];
    const cuspTotal: number = independentArcLength(cusp, 1);
    const cuspRun = countSqrtCalls(() => cutParameter(cusp, "fraction", 0.52));
    assert.notEqual(cuspRun.value, undefined);
    const cuspLength: number = independentArcLength(cusp, cuspRun.value!);
    assert.ok(
      Math.abs(cuspLength - 0.52 * cuspTotal) <= 1e-5 * cuspTotal,
      `cusp error ${Math.abs(cuspLength - 0.52 * cuspTotal)} > ${1e-5 * cuspTotal}`,
    );
    assert.ok(
      cuspRun.calls <= 600,
      `cusped cubic took ${cuspRun.calls} speed evaluations (expected <= 600)`,
    );

    // Length mode and boundary controls.
    const byLength: number | undefined = cutParameter(
      arch,
      "length",
      0.6 * archTotal,
    );
    assert.notEqual(byLength, undefined);
    assert.ok(
      Math.abs(independentArcLength(arch, byLength!) - 0.6 * archTotal) <=
        1e-5 * archTotal,
    );
    assert.equal(cutParameter(arch, "fraction", 0), 0);
    assert.equal(cutParameter(arch, "fraction", 1), 1);
    assert.equal(cutParameter(arch, "fraction", -0.1), undefined);
    assert.equal(cutParameter(arch, "fraction", 1.1), undefined);
  });
});
