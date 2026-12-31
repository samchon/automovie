import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieCubicBezierControls3, AutoMovieVector3Tuple, IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

import { contourStripOracle } from "../../test/engine/contourStripOracle";
import { quarterArcSpan } from "../../test/engine/quarterArcSpan";
import { sampleSimplex } from "../../test/engine/sampleSimplex";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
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
    // Every corner is kept, at the phase where its side begins.
    assert.deepEqual(
      sampled.knots.filter((knot) => (4 * knot.phase) % 1 === 0).map(({ p, phase }) => [phase, p]),
      [[0, [0, 0, 0]], [0.25, [1, 0, 0]], [0.5, [1, 1, 0]], [0.75, [0, 1, 0]]],
    );
  });

  test("keeps every chord of a circle within the tolerance, in any direction and size", () => {
    for (const radius of [1e-3, 1e3])
      for (const { turn, back } of TURNED_FRAMES)
        for (const share of [0.1, 0.01]) {
          const circle: IAutoMovieCubicBezierCurve64 = {
            ...ring([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]),
            spans: ([0, 1, 2, 3] as const).map((quadrant): AutoMovieCubicBezierControls3 => {
              const [a, b, c, d] = quarterArcSpan(radius, 0, quadrant).map(turn);
              return [a!, b!, c!, d!];
            }),
          };
          const { knots, unsupported } = sampleContourRing64(circle, share * radius);
          assert.equal(unsupported, undefined);
          for (const [i, { p, phase }] of knots.entries()) {
            const source: AutoMovieVector3Tuple = contourStripOracle.evaluate(circle, phase);
            assert.ok(p.every((value, axis) => Math.abs(value - source[axis]!) <= 1e-12 * radius));
            // A cubic quarter lies at most 2.73e-4 of the radius outside its circle.
            for (const at of sampleSimplex([p, knots[(i + 1) % knots.length]!.p], 16)) {
              const [x, y, z] = back(at);
              const miss: number = Math.hypot(Math.hypot(x, z) - radius, y);
              assert.ok(miss <= (share + 2.73e-4 + 1e-12) * radius, `${miss} of ${radius}`);
            }
          }
        }
  });

  test("marks a collapsed ring as unsupported", () => {
    const sampled = sampleContourRing64(ring([[0, 0, 0], [1, 0, 0], [2, 0, 0]]), 0.1);
    assert.equal(sampled.unsupported, "Generating closed curve has no noncollapsed two-dimensional sampled boundary");
    assert.equal(sampled.period, 1);
  });

  test("keeps the first endpoint of a curve it cannot sample", () => {
    const broken = { ...ring([[5, 6, 7], [1, 0, 0], [1, 1, 0]]), phaseIntervals: [1] };
    const sampled = sampleContourRing64(broken, 0.1);
    assert.equal(sampled.period, 0);
    assert.deepEqual(sampled.knots, [{ p: [5, 6, 7], phase: 0 }]);
    assert.ok(sampled.unsupported!.startsWith("Generating curve representation unresolved: "));
  });
});
