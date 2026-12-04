import { AutoMovieEngineSolidRail } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidAtlas,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidRail,
  IAutoMovieSolidSurface,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * A leaning rail leaves the curve between the square direction and the part's
 * station line, and leaves it square where the station line crosses the curve
 * square or runs along it.
 *
 * Fixture: the part is the plane `y = 0` with its stations along a direction at
 * an angle from z, and the host the plane `z = 0`, so the curve is the x axis,
 * the square direction is z and the station line stands at that angle from it.
 *
 * Scenarios:
 *
 * 1. At 0 and at 90 degrees the rail stands straight above the curve point.
 * 2. At 10 to 80 degrees the rail stands at the chord, leans toward the station
 *    line's side and not past the line.
 * 3. The lean is odd in the angle.
 * 4. At the same angles the square rail does not lean and the station rail leans
 *    by the whole angle.
 * 5. A share of nothing leaves the rail square, and half a share leans less than
 *    the whole one.
 * 6. Projected lean carries the kept direction in world space on a nonlinear
 *    chart of the same plane, where the rail's chart basis has changed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the two planes and what each angle isolates.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the rail the public solver returns.
 * @evidence contracts/development/testing.md#independent-expectations Plane geometry gives the square direction, the station line and the chord. In the shifted chart the two basis vectors combine as (1, -s/5) to give +Z. The square and the station rails at the same angles separate the leaning one from both.
 */
export function test_engine_geometry_solid_rail_lean(): void {
  const CHORD: number = 2;
  const zero: AutoMovieVector3Tuple = [0, 0, 0];
  function plane(
    name: string,
    along: AutoMovieVector3Tuple,
    across: AutoMovieVector3Tuple,
  ): IAutoMovieSolidSurface {
    return {
      name,
      orientation: 1,
      domain: [-100, 100],
      jet: (s: number, t: number): IAutoMovieSolidSurface.IJet => ({
        p: [0, 1, 2].map(
          (k: number): number => s * along[k]! + t * across[k]!,
        ) as AutoMovieVector3Tuple,
        u: along,
        v: across,
        uu: zero,
        uv: zero,
        vv: zero,
      }),
    };
  }
  const host: IAutoMovieSolidAtlas = {
    name: "host",
    faces: [plane("host", [1, 0, 0], [0, 1, 0])],
    kept: (): boolean => true,
  } as unknown as IAutoMovieSolidAtlas;
  function lean(
    degrees: number,
    mode: IAutoMovieSolidRail.Mode,
    share?: number,
  ): number {
    const a: number = (degrees * Math.PI) / 180;
    const point: IAutoMovieSolidIntersection.IPoint = {
      t: 0,
      s: 0,
      phi: 0,
      y: 0,
      theta: 0,
      face: 0,
      point: zero,
      tangent: [1, 0, 0],
      rate: [Math.sin(a), Math.cos(a), 1, 0],
    } as unknown as IAutoMovieSolidIntersection.IPoint;
    const rail: IAutoMovieSolidRail.IRail | null = AutoMovieEngineSolidRail.at(
      plane(
        "part",
        [Math.sin(a), 0, Math.cos(a)],
        [Math.cos(a), 0, -Math.sin(a)],
      ),
      host,
      point,
      "outside",
      CHORD,
      CHORD,
      mode,
      undefined,
      share,
    );
    if (rail === null) throw new Error(`no ${mode} rail at ${degrees}`);
    const [x, y, z]: Readonly<AutoMovieVector3Tuple> = rail.partPoint;
    TestValidator.predicate(
      `${mode} chord at ${degrees}`,
      Math.abs(Math.hypot(x, y, z) - CHORD) < 1e-9 && z > 0,
    );
    return (Math.atan2(x, z) * 180) / Math.PI;
  }
  for (const degrees of [0, 90])
    TestValidator.predicate(
      `square at ${degrees}`,
      Math.abs(lean(degrees, "lean")) < 1e-9,
    );
  for (let degrees: number = 10; degrees <= 80; degrees += 10) {
    const leant: number = lean(degrees, "lean");
    TestValidator.predicate(
      `between at ${degrees}`,
      leant > 1 && leant < degrees,
    );
    TestValidator.predicate(
      `odd at ${degrees}`,
      Math.abs(lean(-degrees, "lean") + leant) < 1e-9,
    );
    TestValidator.predicate(
      `square rail at ${degrees}`,
      Math.abs(lean(degrees, "square")) < 1e-9,
    );
    TestValidator.predicate(
      `station rail at ${degrees}`,
      Math.abs(lean(degrees, "station") - degrees) < 1e-9,
    );
    TestValidator.predicate(
      `no share at ${degrees}`,
      Math.abs(lean(degrees, "lean", 0)) < 1e-9,
    );
    const half: number = lean(degrees, "lean", 0.5);
    TestValidator.predicate(
      `half a share at ${degrees}`,
      half > 0.5 && half < leant,
    );
  }

  const shifted: IAutoMovieSolidSurface = {
    name: "shifted part",
    orientation: 1,
    domain: [-10, 10],
    jet: (s, t) => ({
      p: [t + s * s / 10, 0, s],
      u: [s / 5, 0, 1],
      v: [1, 0, 0],
      uu: [0.2, 0, 0],
      uv: zero,
      vv: zero,
    }),
  };
  const rail = AutoMovieEngineSolidRail.at(
    shifted,
    host,
    {
      t: 0,
      s: 0,
      phi: 0,
      y: 0,
      theta: 0,
      face: 0,
      point: zero,
      tangent: [1, 0, 0],
      second: zero,
      rate: [0, 1, 1, 0],
      rate2: [0, 0, 0, 0],
      angle: Math.PI / 2,
    },
    "outside",
    CHORD,
    CHORD,
    "lean",
    undefined,
    1,
    true,
  );
  if (rail === null) throw new Error("no rail on the shifted chart");
  TestValidator.predicate(
    "kept direction stays parallel to +Z at the rail",
    Math.abs(rail.partAcross[0] - 1) < 1e-9 &&
      Math.abs(rail.partAcross[1] + CHORD / 5) < 1e-9,
  );
}
