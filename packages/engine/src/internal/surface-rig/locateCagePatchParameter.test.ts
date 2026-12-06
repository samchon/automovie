import type {
  IAutoMovieSubdivisionParameter,
  IAutoMovieSurfaceCage,
  IAutoMovieSurfaceCoordinate,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { locateCagePatchParameter } from "./locateCagePatchParameter";

type IQuad = IAutoMovieSurfaceCage["corners"][number];

/** A trapezoid chart quad of patch `patch`, scaled by `k`. */
function trapezoid(patch: number, k: number): IQuad {
  function at(s: number, t: number): IAutoMovieSurfaceCoordinate {
    return { patch, s: s * k, t: t * k };
  }
  return [at(0, 0), at(1, 0), at(0.75, 1), at(0.25, 1)];
}

/** A cage holding the given quads, patch 0 an irregular patch of `faces`. */
function cage(quads: IQuad[], faces: number[]): IAutoMovieSurfaceCage {
  const value: Pick<IAutoMovieSurfaceCage, "cage" | "corners" | "patches"> = {
    cage: {
      positions: [],
      faces: quads.map((): number[] => [0, 1, 2, 3]),
      uvs: [],
      uvFaces: [],
    },
    corners: quads,
    patches: [
      { name: "a", columns: 0, rows: 0, grid: false, faces },
      { name: "b", columns: 0, rows: 0, grid: false, faces: [] },
    ],
  };
  return value as IAutoMovieSurfaceCage;
}

function near(
  actual: IAutoMovieSubdivisionParameter,
  face: number,
  u: number,
  v: number,
): void {
  assert.ok(
    actual.face === face &&
      actual.corner === null &&
      Math.abs(actual.u - u) <= 1e-12 &&
      Math.abs(actual.v - v) <= 1e-12,
    JSON.stringify(actual),
  );
}

describe("locateCagePatchParameter", () => {
  test("inverts the bilinear chart of the face holding the point", () => {
    // The trapezoid's bilinear map takes (u, v) = (0.25, 0.5) to
    // s = 0.125 * 1 + 0.125 * 0.75 + 0.375 * 0.25 = 0.3125, t = 0.5.
    const c: IAutoMovieSurfaceCage = cage([trapezoid(0, 1)], [0]);
    near(locateCagePatchParameter(c, 0, c.patches[0]!, 0.3125, 0.5), 0, 0.25, 0.5);
  });

  test("skips faces whose chart box misses the point", () => {
    const right: IQuad = [
      { patch: 0, s: 0.5, t: 0 },
      { patch: 0, s: 1, t: 0 },
      { patch: 0, s: 1, t: 1 },
      { patch: 0, s: 0.5, t: 1 },
    ];
    const left: IQuad = [
      { patch: 0, s: 0, t: 0 },
      { patch: 0, s: 0.5, t: 0 },
      { patch: 0, s: 0.5, t: 1 },
      { patch: 0, s: 0, t: 1 },
    ];
    const c: IAutoMovieSurfaceCage = cage([left, right], [0, 1]);
    near(locateCagePatchParameter(c, 0, c.patches[0]!, 0.875, 0.25), 1, 0.75, 0.25);
  });

  test("locates a point on a chart far below the working scale", () => {
    const k: number = 2 ** -460;
    const c: IAutoMovieSurfaceCage = cage([trapezoid(0, k)], [0]);
    near(
      locateCagePatchParameter(c, 0, c.patches[0]!, 0.3125 * k, 0.5 * k),
      0,
      0.25,
      0.5,
    );
  });

  test("refuses a face of another patch and a point on no face", () => {
    const foreign: IAutoMovieSurfaceCage = cage([trapezoid(1, 1)], [0]);
    assert.throws(
      () => locateCagePatchParameter(foreign, 0, foreign.patches[0]!, 0.5, 0.5),
      /^Error: surface coordinate face 0 belongs to another patch$/,
    );
    const c: IAutoMovieSurfaceCage = cage([trapezoid(0, 1)], [0]);
    // (0.05, 0.9) lies in the chart box but outside the trapezoid.
    assert.throws(
      () => locateCagePatchParameter(c, 0, c.patches[0]!, 0.05, 0.9),
      /^Error: surface coordinate \(0\.05, 0\.9\) lies on no face of patch a$/,
    );
  });
});
