import { AutoMovieGeometrySolidIntersectionTrace } from "./AutoMovieGeometrySolidIntersectionTrace";
import { AutoMovieGeometrySolidMerge } from "./AutoMovieGeometrySolidMerge";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLoftContract } from "@automovie/interface";

import { AnalyticSolidShapes } from "../../internal/test/engine/AnalyticSolidShapes";
import { requireGeometryValue } from "../../internal/test/engine/geometry/requireGeometryValue";
import type { IAutoMovieSolidAtlas } from "./IAutoMovieSolidAtlas";
import type { IAutoMovieSolidJoin } from "./IAutoMovieSolidJoin";
import type { IAutoMovieSolidRail } from "./IAutoMovieSolidRail";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

describe("AutoMovieGeometrySolidMerge.create", (): void => {
  /**
   * `AutoMovieGeometrySolidMerge.create` names the premise its rail solve failed,
   * with that solve's numbers, and a join's `explain(t)` explains a found rail
   * with the same numbers as `rail(t)`.
   *
   * Fixture: a column of radius 20 standing on the floor plane z = 0, seeded at
   * phase 0, 48 columns, tolerance 1e-12.
   *
   * Scenarios:
   *
   * 1. A part rail at station -5, behind the contact, is refused with a `rails`
   *    diagnostic naming "does not lie on its kept side", "station -5" and
   *    "facing 1".
   * 2. Rails of width 8 on both faces solve: at the first curve point the
   *    explanation has no refusal, facing 1, side 1, lambda 8 within 1e-6, and
   *    the rail of `rail(t)` (the same s and host face).
   */
  test("`AutoMovieGeometrySolidMerge.create` names the premise its rail solve failed, with that solve's numbers, and a join's `explain(t)` explains a found rail with the same numbers as `rail(t)`", (): void => {
    const r: number = 20;
    const part: IAutoMovieSolidSurface = AnalyticSolidShapes.cylinder(
      "column",
      [0, 0, 0],
      [0, 0, 1],
      [1, 0, 0],
      [0, 1, 0],
      r,
    );
    const host: IAutoMovieSolidSurface = AnalyticSolidShapes.plane(
      "floor",
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    );
    const atlas: IAutoMovieSolidAtlas =
      AutoMovieGeometrySolidIntersectionTrace.atlas({ type: "surface", surface: host });
    assert.ok(atlas.faces.length === 1 && atlas.faces[0] === host, "a surface reads as an atlas of that one face");
    assert.ok(AutoMovieGeometrySolidIntersectionTrace.atlas({ type: "atlas", atlas }) === atlas, "an atlas reads as itself");
    function merge(
      width: IAutoMovieSolidJoin.IInput["width"],
    ): IAutoMovieSolidJoin.IResult {
      return AutoMovieGeometrySolidMerge.create({
        part,
        host: { type: "surface", surface: host },
        seed: { phi: 0, s: 0.5, y: r - 0.4, theta: 0.3 },
        count: 48,
        tolerance: 1e-12,
        grazing: 0.05,
        width,
      });
    }

    // 1.
    const refused: IAutoMovieSolidJoin.IResult = merge({
      part: { type: "station", station: -5 },
      host: (): number => 8,
    });
    assert.equal(refused.join, null, "no join");
    const rails: IAutoMovieLoftContract.IDiagnostic | undefined =
      refused.diagnostics.find(
        (d: IAutoMovieLoftContract.IDiagnostic): boolean =>
          d.contract === "rails",
      );
    for (const words of [
      "does not lie on its kept side",
      "station -5",
      "facing 1",
    ])
      assert.ok(rails !== undefined && rails.detail.includes(words), `names ${words}`);

    // 2.
    const solved: IAutoMovieSolidJoin.IResult = merge({
      part: { type: "sampled", width: (): number => 8 },
      host: (): number => 8,
    });
    if (solved.join === null)
      throw new Error(solved.diagnostics.map((d) => d.detail).join("; "));
    const t: number = solved.join.curve.points[0]!.t;
    const read: IAutoMovieSolidRail.IExplanation | null = solved.join.explain(t);
    const rail = requireGeometryValue(solved.join.rail(t));
    if (read === null || read.rail === null || rail === null)
      throw new Error(`no explained rail at ${t}`);
    assert.equal(read.refusal, null, "no refusal");
    assert.ok(Math.abs(read.quantities.facing! - 1) <= 1e-9, "facing 1");
    assert.equal(read.quantities.side, 1, "side 1");
    assert.ok(Math.abs(read.quantities.lambda! - 8) <= 1e-6, "lambda 8");
    assert.ok(Math.abs(read.rail.s - rail.s) <= 1e-12 &&
        read.rail.hostFace === rail.hostFace, "same rail");
  });
});
