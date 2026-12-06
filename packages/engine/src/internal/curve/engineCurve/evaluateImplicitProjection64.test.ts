import type { AutoMovieVector3Tuple, IAutoMovieEvaluateImplicitProjection64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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
    assert.match(message, /^Implicit continuation failure \{/);
    return JSON.parse(message.slice("Implicit continuation failure ".length)) as Record<string, unknown>;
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

  test("refuses missing jets, mismatched shapes and a non-positive search distance", () => {
    const message = /One or two implicit parameter jets and a positive physical search distance required/;
    for (const bad of [
      { partials: [] },
      { partials: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as AutoMovieVector3Tuple[] },
      { target: { value: 3, partials: [0.5, 0] } },
      { maxDistanceMm: 0 },
      { seconds: [[[0, 0, 0]]] as AutoMovieVector3Tuple[][] },
      { seconds: [[]] as AutoMovieVector3Tuple[][], target: { value: 3, partials: [0.5], seconds: [[0]] } },
    ] as Partial<Props>[])
      assert.throws(() => evaluateImplicitProjection64({ ...plane, ...bad }), message);
  });

  test("refuses a zero direction", () => {
    assert.throws(() => evaluateImplicitProjection64({ ...plane, direction: [0, 0, 0] }), /A non-zero implicit projection direction is required/);
  });

  test("reports a direction along the level as singular, with its ray samples", () => {
    const report = failure({ ...plane, direction: [1, 0, 0] });
    assert.equal(report.reason, "singular-continuation-direction");
    assert.equal((report.raySamples as unknown[]).length, 17);
    assert.deepEqual(report.direction, [1, 0, 0]);
  });

  test("reports a level beyond the search distance", () => {
    const report = failure({ ...plane, maxDistanceMm: 1 });
    assert.equal(report.reason, "no-decreasing-step-in-domain");
    assert.ok((report.trials as { insideDomain: boolean }[]).every((t) => !t.insideDomain));
  });

  test("reports a reached level whose final jet is singular along the direction", () => {
    const report = failure({ ...plane, point: [1, 2, 3], direction: [1, 0, 0] });
    assert.equal(report.reason, "singular-final-jet-direction");
  });
});
