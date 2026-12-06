import type {
  IAutoMovieLocateSweepPoint,
  IAutoMovieSweep,
  IAutoMovieSweepFrame,
  IAutoMovieSweepSurface,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { locateSweepPoint } from "./locateSweepPoint";

/** Section planes normal to z at `z(u)`, with the given radius. */
function stack(
  z: (u: number) => number,
  radius: (u: number, v: number) => number,
  correspondence: IAutoMovieSweep["correspondence"] = "direction",
): IAutoMovieSweepSurface {
  const surface: Pick<IAutoMovieSweepSurface, "sweep" | "frame" | "radius"> = {
    sweep: { correspondence } as IAutoMovieSweep,
    frame: (u: number): IAutoMovieSweepFrame => ({
      origin: { x: 0, y: 0, z: z(u) },
      x: { x: 1, y: 0, z: 0 },
      y: { x: 0, y: 1, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    }),
    radius,
  };
  return surface as IAutoMovieSweepSurface;
}

function near(
  actual: IAutoMovieLocateSweepPoint.IResult,
  expected: IAutoMovieLocateSweepPoint.IResult,
): void {
  assert.ok(
    Math.abs(actual.u - expected.u) <= 1e-12 &&
      Math.abs(actual.v - expected.v) <= 1e-12 &&
      Math.abs(actual.offset - expected.offset) <= 1e-12,
    JSON.stringify(actual),
  );
}

describe("locateSweepPoint", () => {
  test("finds the section plane through the point, its turn and radial offset", () => {
    const surface: IAutoMovieSweepSurface = stack(
      (u: number): number => 4 * u,
      (): number => 1,
    );
    near(locateSweepPoint({ surface, point: { x: 2, y: 0, z: 1.3 } }), {
      u: 0.325,
      v: 0,
      offset: 1,
    });
    // Straight below the axis is three quarters of a turn from x.
    near(locateSweepPoint({ surface, point: { x: 0, y: -0.5, z: 2 } }), {
      u: 0.5,
      v: 0.75,
      offset: -0.5,
    });
  });

  test("takes the nearer end when no plane passes through the point", () => {
    const surface: IAutoMovieSweepSurface = stack(
      (u: number): number => 4 * u,
      (): number => 1,
    );
    near(locateSweepPoint({ surface, point: { x: 1, y: 0, z: 9 } }), {
      u: 1,
      v: 0,
      offset: 0,
    });
    near(locateSweepPoint({ surface, point: { x: 0, y: 2, z: -1 } }), {
      u: 0,
      v: 0.25,
      offset: 1,
    });
  });

  test("keeps the crossing nearest the surface among several", () => {
    // z = 2 sin(pi u) meets z = 1 at u = 1/6 and 5/6; the surface is 3 m out
    // at the first crossing and 1 m out at the second.
    const surface: IAutoMovieSweepSurface = stack(
      (u: number): number => 2 * Math.sin(Math.PI * u),
      (u: number): number => (u < 0.5 ? 3 : 1),
    );
    near(locateSweepPoint({ surface, point: { x: 1, y: 0, z: 1 } }), {
      u: 5 / 6,
      v: 0,
      offset: 0,
    });
  });

  test("refuses a sweep by parameter", () => {
    assert.throws(
      () =>
        locateSweepPoint({
          surface: stack(
            (u: number): number => u,
            (): number => 1,
            "parameter",
          ),
          point: { x: 0, y: 0, z: 0 },
        }),
      /^Error: sweep point location requires direction correspondence$/,
    );
  });
});
