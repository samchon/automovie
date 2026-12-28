import { AutoMovieGeometryMath, AutoMovieGeometrySceneGraphOperations } from "@automovie/geometry";
import type { IAutoMovieDrivenCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { expect, test, vi } from "vitest";

import { layHumanTurnCurves } from "./layHumanTurnCurves";

test.each([16, 32])("Share turn basis evaluations and certify mouth separation between samples — the three curves of %i jaw turns share every interior angle", (count) => {
  const sine = vi.spyOn(AutoMovieGeometryMath, "sin");
  let calls = 0;
  let curves: IAutoMovieDrivenCurve[][] = [];
  try {
    curves = Array.from({ length: count }, () => layHumanTurnCurves([10, 20, 30]));
    calls = sine.mock.calls.length;
  } finally {
    sine.mockRestore();
  }
  for (const set of curves) {
    assert.deepEqual(set.map((curve) => curve.points.length), [31, 31, 31]);
    for (let i = 0; i <= 30; ++i) {
      // Independent 100 mm arc with an additional linear opening.
      const y = (a: number): number => AutoMovieGeometryMath.sin(a * Math.PI / 180) * 100 + 0.25 * a;
      let placed = 0;
      for (const [j, curve] of set.entries()) {
        const { source, output } = curve.points[i]!;
        assert.equal(source, i);
        if (i % 10 === 0) assert.equal(output, i === 10 * (j + 1) ? 1 : 0);
        placed += y(10 * (j + 1)) * output;
      }
      assert.ok(Math.abs(placed - y(i)) < 1e-9);
    }
  }
  // Two sines at the three interpolation knots and 27 intermediate angles.
  assert.ok(calls <= 2 * (3 + 27) * count, String(calls));
});

test.each([[[12, 24]], [[10, 20, 30]]])("shapes read at the angles %j hold a point still over the whole turn", (angles): void => {
  const curves: IAutoMovieDrivenCurve[] = layHumanTurnCurves(angles);
  const weights = curves.map((curve) => AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(curve));
  angles.forEach((angle, i): void => assert.deepEqual(weights.map((weigh): number => weigh(angle)), angles.map((_, k): number => (k === i ? 1 : 0))));
  assert.deepEqual(weights.map((weigh): number => weigh(0)), angles.map((): number => 0));

  /** What a point 0.1 m from the axis moves before the turn, and a corrective that grows with the angle. */
  const moved = (angle: number): [number, number] => {
    const turn: number = (angle * Math.PI) / 180;
    return [0.1 * (AutoMovieGeometryMath.cos(turn) - 1) + (angles.length > 2 ? 0.0002 * angle : 0), -0.1 * AutoMovieGeometryMath.sin(turn)];
  };
  for (let angle: number = 0; angle <= angles.at(-1)!; angle += 0.25)
    for (const axis of [0, 1] as const) {
      const held: number = angles.reduce((sum, at, i): number => sum + weights[i]!(angle) * moved(at)[axis], 0);
      expect(Math.abs(held - moved(angle)[axis]), `${angle} degrees`).toBeLessThan(4e-6);
    }
});

test.each([16, 32])("the weighted displacements of %i turns stay within their chord bounds", (count) => {
  for (let i = 0; i < count; ++i) {
    // The second derivative in radians is a radius vector turning
    // about the hinge. A linear slide contributes no curvature.
    const radius = 100 * (i + 1) / count;
    const angles = i % 2 ? [10, 20, 30] : [12.25, 23.75];
    const move = (angle: number) => {
      const turn = angle * Math.PI / 180;
      return [
        radius * (AutoMovieGeometryMath.cos(turn) - 1) + (angles.length === 3 ? 0.25 * angle : 0),
        radius * AutoMovieGeometryMath.sin(turn),
      ] as const;
    };
    const curves = layHumanTurnCurves(angles);
    const weights = curves.map((curve) => AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(curve));
    const shifts = angles.map(move);
    const knots = curves[0]!.points;
    for (let j = 1; j < knots.length; ++j) {
      const from = knots[j - 1]!.source;
      const step = knots[j]!.source - from;
      const radians = step * Math.PI / 180;
      const bound = radius * (radians * radians) / 8;
      for (const fraction of [0.25, 0.5, 0.75]) {
        const angle = from + fraction * step;
        const [x, y] = move(angle);
        let dx = -x;
        let dy = -y;
        for (const [index, weigh] of weights.entries()) {
          const weight = weigh(angle);
          dx += weight * shifts[index]![0];
          dy += weight * shifts[index]![1];
        }
        assert.ok(AutoMovieGeometryMath.hypot(dx, dy) <= bound, JSON.stringify({ angle, radius, dx, dy, bound }));
      }
    }
  }
});
