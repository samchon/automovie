import { AutoMovieEngineSolidIntersection } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidSurface,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * A walked loop closes the first time it comes round, wherever the walk's last
 * step would land.
 *
 * Fixture: a cylinder of radius 10 mm leaning by an angle from a plane's normal
 * crosses the plane in an ellipse of half axes 10 and 10 over the cosine of the
 * angle, whose perimeter Ramanujan's second formula gives. The leans run from 0
 * to 60 degrees by a quarter degree, so the stretch left before the start takes
 * every share of a step, just over one among them.
 *
 * Scenarios:
 *
 * 1. Every trace is closed and its 12 points' chords sum to the perimeter within
 *    20 %; a loop walked twice would sum to twice that.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the fixture, its closed form and why the leans are swept.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the traced points the public intersection returns.
 * @evidence contracts/development/testing.md#independent-expectations The perimeter is an ellipse's, from the radius and the lean alone.
 * @evidence contracts/development/testing.md#distinguishing-cases A walk that misses its start goes round again and doubles the length.
 */
export function test_engine_geometry_solid_intersection_walk_closes(): void {
  const r: number = 10;
  const plane: IAutoMovieSolidSurface = {
    name: "plane",
    orientation: 1,
    domain: [-100, 100],
    jet: (u: number, v: number): IAutoMovieSolidSurface.IJet => ({
      p: [u, v, 0],
      u: [1, 0, 0],
      v: [0, 1, 0],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [0, 0, 0],
    }),
  };
  function post(lean: number): IAutoMovieSolidSurface {
    const [c, s]: [number, number] = [Math.cos(lean), Math.sin(lean)];
    const turned = (
      x: number,
      y: number,
      z: number,
    ): AutoMovieVector3Tuple => [c * x + s * z, y, c * z - s * x];
    return {
      name: "post",
      orientation: 1,
      domain: [-100, 100],
      period: 2 * Math.PI,
      jet: (u: number, v: number): IAutoMovieSolidSurface.IJet => {
        const [cv, sv]: [number, number] = [Math.cos(v), Math.sin(v)];
        return {
          p: turned(r * cv, r * sv, u),
          u: turned(0, 0, 1),
          v: turned(-r * sv, r * cv, 0),
          uu: [0, 0, 0],
          uv: [0, 0, 0],
          vv: turned(-r * cv, -r * sv, 0),
        };
      },
    };
  }
  const failures: string[] = [];
  for (let quarter: number = 0; quarter <= 240; ++quarter) {
    const lean: number = (quarter * Math.PI) / 720;

    // The station line at phase pi / 2 meets the plane at [0, r, 0].
    const traced: IAutoMovieSolidIntersection.IResult =
      AutoMovieEngineSolidIntersection.trace({
        part: post(lean),
        host: plane,
        seed: { s: 0, phi: Math.PI / 2, y: 0, theta: r },
        parameter: { kind: "arc" },
        count: 12,
        tolerance: 1e-6,
        grazing: 0.01,
      });
    if (traced.curve === null) {
      failures.push(`${quarter / 4} degrees: ${traced.diagnostics[0]?.detail}`);
      continue;
    }
    const points: AutoMovieVector3Tuple[] = traced.curve.points.map(
      (p: IAutoMovieSolidIntersection.IPoint): AutoMovieVector3Tuple =>
        p.point as AutoMovieVector3Tuple,
    );
    const length: number = points.reduce(
      (sum: number, p: AutoMovieVector3Tuple, k: number): number => {
        const q: AutoMovieVector3Tuple = points[(k + 1) % points.length]!;
        return sum + Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      },
      0,
    );
    const [a, b]: [number, number] = [r / Math.cos(lean), r];
    const h: number = ((a - b) / (a + b)) ** 2;
    const perimeter: number =
      Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
    if (Math.abs(length - perimeter) > 0.2 * perimeter)
      failures.push(`${quarter / 4} degrees: ${length} mm of ${perimeter}`);
  }
  TestValidator.equals("loops walked once", failures, []);
}
