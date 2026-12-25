import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLoftContract } from "@automovie/interface";

import { AnalyticSolidShapes } from "../test/engine/AnalyticSolidShapes";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { solidJoinCompose } from "./solidJoinCompose";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";
import type { IAutoMovieSolidRail } from "../../geometry/solid/IAutoMovieSolidRail";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

// A column of radius 20 standing on the floor plane z = 0, seeded at phase 0.
const RADIUS: number = 20;
const COLUMN: IAutoMovieSolidSurface = AnalyticSolidShapes.cylinder("column", [0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0], RADIUS);
const FLOOR: IAutoMovieSolidSurface = AnalyticSolidShapes.plane("floor", [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);

function merge(width: IAutoMovieSolidJoin.IInput["width"]): IAutoMovieSolidJoin.IResult {
  return solidJoinCompose(
    {
      part: COLUMN,
      host: { type: "surface", surface: FLOOR },
      seed: { phi: 0, s: 0.5, y: RADIUS - 0.4, theta: 0.3 },
      count: 48,
      tolerance: 1e-12,
      grazing: 0.05,
      width,
    },
    "outside",
    false,
  );
}

describe("solidJoinCompose", (): void => {
  test("names the refused rail premise with its numbers", (): void => {
    const refused: IAutoMovieSolidJoin.IResult = merge({ part: { type: "station", station: -5 }, host: (): number => 8 });
    assert.equal(refused.join, null);
    const rails: IAutoMovieLoftContract.IDiagnostic | undefined = refused.diagnostics.find((d: IAutoMovieLoftContract.IDiagnostic): boolean => d.contract === "rails");
    for (const words of ["does not lie on its kept side", "station -5", "facing 1"]) assert.ok(rails !== undefined && rails.detail.includes(words), words);
  });

  test("explains a solved rail with the numbers of the rail reader", (): void => {
    const solved: IAutoMovieSolidJoin.IResult = merge({ part: { type: "sampled", width: (): number => 8 }, host: (): number => 8 });
    if (solved.join === null) throw new Error(solved.diagnostics.map((d: IAutoMovieLoftContract.IDiagnostic): string => d.detail).join("; "));
    const t: number = solved.join.curve.points[0]!.t;
    const read: IAutoMovieSolidRail.IExplanation | null = solved.join.explain(t);
    const rail = requireGeometryValue(solved.join.rail(t));
    if (read === null || read.rail === null || rail === null) throw new Error(`no explained rail at ${t}`);
    assert.equal(read.refusal, null);
    assert.ok(Math.abs(read.quantities.facing! - 1) <= 1e-9);
    assert.equal(read.quantities.side, 1);
    assert.ok(Math.abs(read.quantities.lambda! - 8) <= 1e-6);
    assert.ok(Math.abs(read.rail.s - rail.s) <= 1e-12 && read.rail.hostFace === rail.hostFace);
  });

  test("isolates returned column and ribbon arrays from caller mutation on repeated grid and non-grid t", (): void => {
    const solved: IAutoMovieSolidJoin.IResult = merge({
      part: { type: "sampled", width: (): number => 8 },
      host: (): number => 8,
    });
    if (solved.join === null)
      throw new Error(
        solved.diagnostics
          .map((d: IAutoMovieLoftContract.IDiagnostic): string => d.detail)
          .join("; "),
      );
    const join: IAutoMovieSolidJoin.IJoin = solved.join;
    const gridT: number = join.curve.points[0]!.t;
    const nonGridT: number = gridT + 0.137;

    // Rail-only queries before column queries must remain unaffected and retain no hidden jet cache.
    const railOnly: IAutoMovieSolidRail.IRail | null = requireGeometryValue(
      join.rail(nonGridT + 0.211),
    );
    assert.ok(railOnly !== null);

    for (const t of [gridT, nonGridT]) {
      const first: IAutoMovieSolidJoin.IColumn | null = requireGeometryValue(
        join.column(t),
      );
      assert.ok(first !== null);
      const snapshot: string = JSON.stringify(first);
      first.start.point[0] = 999;
      first.start.first[1] = -999;
      first.start.second[2] = 777;
      first.end.point[0] = -888;
      first.outward[2] = 555;
      first.rail.hostPoint[0] = 444;

      const second: IAutoMovieSolidJoin.IColumn | null = requireGeometryValue(
        join.column(t),
      );
      assert.ok(second !== null);
      assert.notStrictEqual(second, first);
      assert.equal(JSON.stringify(second), snapshot);
    }
  });
});
