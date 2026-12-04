import { AutoMovieEngineSolidSharedCurve } from "@automovie/engine";
import type {
  IAutoMovieSolidIntersection,
  IAutoMovieSolidSharedCurve,
  IAutoMovieSolidSurface,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * The shared curve keeps one loop's analytic contact and the owner's refusal
 * when the host chart cannot evaluate a requested clock.
 *
 * Scenarios:
 *
 * 1. A planar host and cylindrical part share one turn of a unit circle. Keep its
 *    eight stored points and evaluate the half-step between two of them.
 * 2. A host point outside its chart during preparation retains its clock and
 *    reason in the diagnostic. The corresponding failure in a later read
 *    returns null.
 */
export function test_engine_geometry_solid_shared_curve(): void {
  const host: IAutoMovieSolidSurface = {
    name: "plane",
    orientation: 1,
    domain: [-2, 2],
    jet(u: number, v: number): IAutoMovieSolidSurface.IJet {
      return {
        p: [u, v, 0],
        u: [1, 0, 0],
        v: [0, 1, 0],
        uu: [0, 0, 0],
        uv: [0, 0, 0],
        vv: [0, 0, 0],
      };
    },
  };
  const part: IAutoMovieSolidSurface = {
    name: "cylinder",
    orientation: -1,
    period: 2 * Math.PI,
    domain: [-2, 2],
    jet(station: number, phase: number): IAutoMovieSolidSurface.IJet {
      const cos: number = Math.cos(phase);
      const sin: number = Math.sin(phase);
      return {
        p: [cos, sin, station],
        u: [0, 0, 1],
        v: [-sin, cos, 0],
        uu: [0, 0, 0],
        uv: [0, 0, 0],
        vv: [-cos, -sin, 0],
      };
    },
  };
  const input: IAutoMovieSolidSharedCurve.IInput = {
    host,
    part,
    count: 8,
    tolerance: 1e-8,
    grazing: 0.05,
    keep: "outside",
    start: [0, 0],
    loop: circleWithinHost,
  };

  const result: IAutoMovieSolidSharedCurve.IResult =
    AutoMovieEngineSolidSharedCurve.create(input);
  if (result.shared === null)
    throw new Error("The analytic surfaces must share the declared circle");
  const curve: IAutoMovieSolidIntersection.ICurve = result.shared.curve;
  const halfStep: number = Math.PI / 8;
  const sampled: IAutoMovieSolidIntersection.IPoint | null = curve.at(halfStep);
  TestValidator.predicate(
    "the owned clock evaluates the analytic contact between stored points",
    result.diagnostics.length === 0 &&
      curve.points.length === input.count &&
      curve.at(0) === curve.points[0] &&
      sampled !== null &&
      nclose(sampled.point[0], Math.cos(halfStep), 1e-12) &&
      nclose(sampled.point[1], Math.sin(halfStep), 1e-12) &&
      nclose(sampled.point[2], 0, 1e-12),
  );

  const rejectedClock: number = Math.PI / 4;
  const refused: IAutoMovieSolidSharedCurve.IResult =
    AutoMovieEngineSolidSharedCurve.create({
      ...input,
      loop(t: number): ReturnType<IAutoMovieSolidSharedCurve.Loop> {
        return t === rejectedClock ? outsideHost() : circleWithinHost(t);
      },
    });
  TestValidator.equals(
    "an unavailable scheduled point retains its original refusal",
    [
      refused.shared,
      refused.diagnostics[0]?.contract,
      refused.diagnostics[0]?.detail,
    ],
    [
      null,
      "shared loop",
      `at clock ${rejectedClock}: the loop leaves the host face's domain at [3, 0]`,
    ],
  );
  TestValidator.predicate(
    "a read outside the host chart yields no point",
    curve.at(-halfStep) === null,
  );
}

function circleWithinHost(
  t: number,
): ReturnType<IAutoMovieSolidSharedCurve.Loop> {
  if (t < 0) return outsideHost();
  const cos: number = Math.cos(t);
  const sin: number = Math.sin(t);
  return {
    point: [cos, sin],
    first: [-sin, cos],
    second: [-cos, -sin],
  };
}

function outsideHost(): ReturnType<IAutoMovieSolidSharedCurve.Loop> {
  return { point: [3, 0], first: [0, 0], second: [0, 0] };
}
