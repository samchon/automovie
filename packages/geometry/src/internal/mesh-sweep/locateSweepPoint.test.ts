import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieLocateSweepPoint,
  IAutoMovieSweep,
  IAutoMovieOrientedPlane,
  IAutoMovieSweepSurface,
} from "@automovie/interface";

import { locateSweepPoint } from "./locateSweepPoint";

/** Section planes normal to z at `z(u)`, with the given radius. */
function stack(
  z: (u: number) => number,
  radius: (u: number, v: number) => number,
  correspondence: IAutoMovieSweep["correspondence"] = "direction",
): IAutoMovieSweepSurface {
  const surface: Pick<IAutoMovieSweepSurface, "sweep" | "path" | "frame" | "radius"> = {
    sweep: { correspondence } as IAutoMovieSweep,
    path: { length: 4 } as IAutoMovieSweepSurface["path"],
    frame: (u: number): IAutoMovieOrientedPlane => ({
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
    near(locateSweepPoint({ surface, separation: 0.5, point: { x: 2, y: 0, z: 1.3 } }), {
      u: 0.325,
      v: 0,
      offset: 1,
    });
    // Straight below the axis is three quarters of a turn from x.
    near(locateSweepPoint({ surface, separation: 0.5, point: { x: 0, y: -0.5, z: 2 } }), {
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
    near(locateSweepPoint({ surface, separation: 0.5, point: { x: 1, y: 0, z: 9 } }), {
      u: 1,
      v: 0,
      offset: 0,
    });
    near(locateSweepPoint({ surface, separation: 0.5, point: { x: 0, y: 2, z: -1 } }), {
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
    near(locateSweepPoint({ surface, separation: 0.5, point: { x: 1, y: 0, z: 1 } }), {
      u: 5 / 6,
      v: 0,
      offset: 0,
    });
  });

  test("finds two planes between two samples, and a plane that only touches the point", () => {
    // z = 4 u (1 - u) reaches 1 at u = 1/2 only, and meets 1 - 4e-6 at
    // u = 1/2 -+ 0.001, both between the samples at 3/7 and 4/7.
    const surface: IAutoMovieSweepSurface = stack(
      (u: number): number => 4 * u * (1 - u),
      (u: number): number => (u < 0.5 ? 3 : 1),
    );
    const close = locateSweepPoint({ surface, separation: 0.6, point: { x: 1, y: 0, z: 1 - 4e-6 } });
    assert.ok(Math.abs(close.u - 0.501) <= 1e-9 && close.offset === 0, JSON.stringify(close));
    const touching = locateSweepPoint({ surface, separation: 0.6, point: { x: 1, y: 0, z: 1 } });
    assert.ok(Math.abs(touching.u - 0.5) <= 1e-6, JSON.stringify(touching));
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
          separation: 0.5,
          point: { x: 0, y: 0, z: 0 },
        }),
      /^Error: sweep point location requires direction correspondence$/,
    );
  });
});
