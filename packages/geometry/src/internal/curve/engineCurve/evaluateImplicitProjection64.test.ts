import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieEvaluateImplicitProjection64 } from "@automovie/interface";

import { evaluateImplicitProjection64 } from "./evaluateImplicitProjection64";

type Props = IAutoMovieEvaluateImplicitProjection64.IProps;
// The height field f = z and the squared radius f = |p|^2, with exact jets.
const height = (): IAutoMovieEvaluateImplicitProjection64.IFieldJet => ({ value: 0, gradient: [0, 0, 1], hessian: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] });
const heightAt = (p: AutoMovieVector3Tuple): IAutoMovieEvaluateImplicitProjection64.IFieldJet => ({ ...height(), value: p[2] });
const sphere = (p: AutoMovieVector3Tuple): IAutoMovieEvaluateImplicitProjection64.IFieldJet => ({
  value: p[0] * p[0] + p[1] * p[1] + p[2] * p[2],
  gradient: [2 * p[0], 2 * p[1], 2 * p[2]],
  hessian: [[2, 0, 0], [0, 2, 0], [0, 0, 2]],
});
const plane: Props = {
  point: [1, 2, 0],
  partials: [[1, 0, 0]],
  direction: [0, 0, 2],
  target: { value: 3, partials: [0.5] },
  field: heightAt,
  maxDistanceMm: 10,
};
const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-9): void =>
  actual.forEach((x: number, i: number): void => assert.ok(Math.abs(x - expected[i]!) <= tolerance, `${i}: ${x} vs ${expected[i]}`));
const failure = (props: Props): Record<string, unknown> => {
  try {
    evaluateImplicitProjection64(props);
  } catch (error) {
    const message: string = (error as Error).message;
    assert.match(message, /^Implicit projection failure \{/);
    return JSON.parse(message.slice("Implicit projection failure ".length)) as Record<string, unknown>;
  }
  throw new Error("no failure");
};

describe("evaluateImplicitProjection64", () => {
  test("moves along the unit direction to a linear level and carries its partials", () => {
    const out = evaluateImplicitProjection64(plane);
    near(out.point, [1, 2, 3]);
    near([out.offsetMm, out.residual, out.directionalDerivative], [3, 0, 1]);
    // A unit step in u must also climb 0.5 in f, so it gains 0.5 along z.
    near(out.partials[0]!, [1, 0, 0.5]);
    assert.deepEqual(out.seconds, []);
  });

  test("solves a curved level and propagates the analytic second derivative", () => {
    const out = evaluateImplicitProjection64({
      point: [1, 0, 0],
      partials: [[0, 1, 0]],
      seconds: [[[0, 0, 0]]],
      direction: [1, 0, 0],
      target: { value: 4, partials: [0], seconds: [[0]] },
      field: sphere,
      maxDistanceMm: 5,
    });
    near(out.point, [2, 0, 0]);
    near([out.offsetMm, out.directionalDerivative], [1, 4]);
    near(out.partials[0]!, [0, 1, 0]);
    // On the circle x = sqrt(4 - u^2) through (2, 0), x'' = -1/2 at u = 0.
    near(out.seconds[0]![0]!, [-0.5, 0, 0]);
  });

  test("reads the field once at each place of the ray, whether it finds a crossing or reports", () => {
    for (const target of [4, 400]) {
      const places: string[] = [];
      const run = () => evaluateImplicitProjection64({
        ...plane, point: [-0.7, 0, 0], direction: [1, 0, 0], partials: [[0, 1, 0]],
        target: { value: target, partials: [0] }, maxCurvature: 2,
        field: (p) => {
          places.push(p.join());
          return sphere(p);
        },
      });
      if (target === 4) near([run().offsetMm], [-1.3]);
      else assert.throws(run, /no-crossing-in-domain/);
      assert.equal(new Set(places).size, places.length);
      // The two ends, the seed and the halvings between, with a few steps of Newton's method.
      assert.ok(places.length <= 24, `${places.length}`);
    }
  });

  test("refuses missing jets, mismatched shapes and a non-positive search distance", () => {
    const message = /One or more implicit parameter jets, a positive physical search distance and a nonnegative curvature bound required/;
    for (const bad of [
      { partials: [] },
      { partials: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as AutoMovieVector3Tuple[] },
      { target: { value: 3, partials: [0.5, 0] } },
      { maxDistanceMm: 0 },
      { maxCurvature: -1 },
      { seconds: [[[0, 0, 0]]] as AutoMovieVector3Tuple[][] },
      { seconds: [[]] as AutoMovieVector3Tuple[][], target: { value: 3, partials: [0.5], seconds: [[0]] } },
    ] as Partial<Props>[])
      assert.throws(() => evaluateImplicitProjection64({ ...plane, ...bad }), message);
  });

  test("refuses a zero direction", () => {
    assert.throws(() => evaluateImplicitProjection64({ ...plane, direction: [0, 0, 0] }), /A non-zero implicit projection direction is required/);
  });

  test("moves to the nearer of two crossings, behind the seed too, and proves it", () => {
    // From x = -1.5 inside the sphere of radius 2, the near wall lies at x = -2.
    const inside: Props = { ...plane, point: [-1.5, 0, 0], direction: [1, 0, 0], target: { value: 4, partials: [0] }, field: sphere, partials: [[0, 1, 0]] };
    const out = evaluateImplicitProjection64({ ...inside, maxCurvature: 2 });
    near([out.offsetMm], [-0.5]);
    assert.equal(out.proven, true);
    assert.equal(evaluateImplicitProjection64(inside).proven, false);
  });

  test("lands on the near face of a wall of any thickness and any size", () => {
    for (const unit of [1e-6, 1, 1e6]) {
      // f = x (x - w) with a wall w a millionth of the way across.
      const w = 1e-6 * unit;
      const out = evaluateImplicitProjection64({
        ...plane, point: [-unit, 0, 0], direction: [1, 0, 0], partials: [[0, 1, 0]], target: { value: 0, partials: [0] }, maxDistanceMm: 10 * unit, maxCurvature: 2,
        field: ([x]) => ({ value: x * (x - w), gradient: [2 * x - w, 0, 0], hessian: [[2, 0, 0], [0, 0, 0], [0, 0, 0]] }),
      });
      assert.ok(Math.abs(out.offsetMm - unit) <= 1e-9 * unit);
    }
  });

  test("finds and proves the crossing for a seed far from the origin", () => {
    const far = 1e9;
    const out = evaluateImplicitProjection64({
      ...plane, point: [far - 1.5, far, -far], direction: [1, 0, 0], partials: [[0, 1, 0]], target: { value: 4, partials: [0] }, maxCurvature: 2,
      field: (p) => sphere([p[0] - far, p[1] - far, p[2] + far]),
    });
    // Eight epsilons of the seed's coordinate tell places apart there, 1.8e-6.
    near([out.offsetMm], [-0.5], 2e-6);
    assert.equal(out.proven, true);
  });

  test("tells what a failed search proves", () => {
    // The ray at height y passes the sphere of radius 2 on a tangent at y = 2 and misses it above.
    const at = (y: number, maxCurvature?: number): Record<string, unknown> => failure({
      ...plane, point: [-5, y, 0], direction: [1, 0, 0], partials: [[0, 1, 0]], target: { value: 4, partials: [0] }, field: sphere,
      ...(maxCurvature === undefined ? {} : { maxCurvature }),
    });
    const touched = at(2, 2);
    assert.equal(touched.reason, "level-touched-without-crossing");
    near([touched.touchedOffsetMm as number], [5], 1e-6);
    assert.match(touched.qualification as string, /two crossings closer than that may exist/);
    const missed = at(2.1, 2);
    assert.equal(missed.reason, "no-crossing-in-domain");
    assert.equal(missed.touchedOffsetMm, null);
    assert.match(missed.qualification as string, /^No crossing exists on the ray/);
    assert.match(at(2.1).qualification as string, /^No bound on the second derivative was stated/);
  });

  test("reports a direction along the level as without a crossing, with its ray samples", () => {
    const report = failure({ ...plane, direction: [1, 0, 0] });
    assert.equal(report.reason, "no-crossing-in-domain");
    assert.deepEqual(report.direction, [1, 0, 0]);
    // The evidence spans the whole search and shows the field level at zero, off its target of three.
    const samples = report.raySamples as { offsetMm: number; level: number; directionalDerivative: number }[];
    assert.deepEqual([samples[0]!.offsetMm, samples.at(-1)!.offsetMm], [-10, 10]);
    for (const [i, { offsetMm, level, directionalDerivative }] of samples.entries()) {
      assert.ok(i === 0 || offsetMm > samples[i - 1]!.offsetMm, `sample ${i} follows the one before`);
      assert.deepEqual([level, directionalDerivative], [0, 0]);
    }
  });

  test("reports a level beyond the search distance", () => {
    const report = failure({ ...plane, maxDistanceMm: 1 });
    assert.equal(report.reason, "no-crossing-in-domain");
  });

  test("reports a level the ray runs along without crossing", () => {
    const report = failure({ ...plane, point: [1, 2, 3], direction: [1, 0, 0] });
    assert.equal(report.reason, "level-touched-without-crossing");
  });
});
