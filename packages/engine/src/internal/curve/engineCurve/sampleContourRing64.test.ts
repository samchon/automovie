import type { IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sampleContourRing64 } from "./sampleContourRing64";

function ring(points: [number, number, number][]): IAutoMovieCubicBezierCurve64 {
  return {
    type: "cubicBezier",
    name: "ring",
    closed: true,
    unit: "mm",
    phaseUnit: "turn",
    phaseIntervals: points.map(() => 1 / points.length),
    spans: points.map((p, i) => {
      const q = points[(i + 1) % points.length]!;
      const at = (t: number): [number, number, number] => [0, 1, 2].map((k) => p[k]! + (q[k]! - p[k]!) * t) as [number, number, number];
      return [at(0), at(1 / 3), at(2 / 3), at(1)];
    }),
  };
}

describe("sampleContourRing64", () => {
  test("samples a square with its period and no refusal", () => {
    const sampled = sampleContourRing64(ring([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]), 0.1);
    assert.equal(sampled.name, "ring");
    assert.equal(sampled.period, 1);
    assert.equal(sampled.unsupported, undefined);
    assert.ok(sampled.knots.length >= 4);
    assert.deepEqual(sampled.knots[0]!.p, [0, 0, 0]);
  });

  test("marks a collapsed ring as unsupported", () => {
    const sampled = sampleContourRing64(ring([[0, 0, 0], [1, 0, 0], [2, 0, 0]]), 0.1);
    assert.ok(sampled.unsupported !== undefined);
  });

  test("keeps the first endpoint of a curve it cannot sample", () => {
    const broken = { ...ring([[5, 6, 7], [1, 0, 0], [1, 1, 0]]), phaseIntervals: [1] };
    const sampled = sampleContourRing64(broken, 0.1);
    assert.equal(sampled.period, 0);
    assert.deepEqual(sampled.knots, [{ p: [5, 6, 7], phase: 0 }]);
    assert.ok(sampled.unsupported!.startsWith("Generating curve representation unresolved: "));
  });
});
