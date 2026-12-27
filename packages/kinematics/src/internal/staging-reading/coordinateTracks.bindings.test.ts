import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCoupling,
  IAutoMovieRigCouplingTable,
  IAutoMovieStaging,
  IAutoMovieStagingBindings,
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stageSixLegged } from "../test/stageSixLegged";
import { atMoment } from "../test/trial/atMoment";
import { spanOf } from "../test/trial/spanOf";
import { coordinateTracks } from "./coordinateTracks";

test("joint bindings report every missing use and keep independent ties at their own ordinals", (): void => {
  const drive: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["east", "frame"], joint: "axis" };
  const other: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["west"], joint: "axis" };
  const rows: readonly IAutoMovieRigCouplingTable.IRow[] = [{ leader: 0, follower: 0 }, { leader: 1, follower: 1 }];
  let visits: number = 0;
  const bindings: IAutoMovieStagingBindings = {
    prefix: "tie", during: spanOf(atMoment("begin")),
    members: [
      {
        get joint(): IAutoMovieEnvironmentCoupling.IJoint { ++visits; return drive; },
        as: { type: "coordinate", coordinate: { body: "walker", of: "upper-0" } },
      },
      { joint: other, as: { type: "direction", relation: "slide", direction: "y" } },
    ],
    couplings: [
      {
        type: "table", rows,
        leader: { ...drive, thing: ["east/frame"] },
        follower: { ...other, joint: "absent" },
      },
      { type: "table", leader: drive, follower: other, rows },
      {
        type: "sum", range: { least: 0, most: 0 },
        terms: [
          { coordinate: drive, factor: 1 },
          { coordinate: { ...other, joint: "x" }, times: { ...other, joint: "y" }, factor: -1 },
        ],
      },
    ],
  };
  const group: IAutoMovieStagingGroup = {
    type: "group", id: "series", bindings, statements: [], until: atMoment("stop"),
    location: { file: "assembly.ts", line: 8, column: 1 },
  };
  const report: Reading.IReadingReport = Reading.openReport("bindings");
  const expanded: IAutoMovieStaging = coordinateTracks(stageSixLegged([group]), report);
  const result: IAutoMovieStagingStatement = expanded.statements[0]!;
  assert.ok(result.type === "group");
  assert.equal(result.until, group.until);
  assert.deepEqual(result.statements.map((one: IAutoMovieStagingStatement): string => one.id), ["tie1"]);
  const tie: IAutoMovieStagingStatement = result.statements[0]!;
  assert.ok(tie.type === "coupling" && tie.tie.type === "table");
  assert.equal(tie.location, group.location);
  assert.equal(tie.tie.leader, bindings.members[0]!.as);
  assert.equal(tie.tie.follower, bindings.members[1]!.as);
  assert.deepEqual(report.errors.map(({ kind, segments }: typeof report.errors[number]): string[] => [kind, segments.join(".")]), [
    ["reference", "statements.0.bindings.couplings.0.leader"],
    ["reference", "statements.0.bindings.couplings.0.follower"],
    ["reference", "statements.0.bindings.couplings.2.terms.1.coordinate"],
    ["reference", "statements.0.bindings.couplings.2.terms.1.times"],
  ]);
  assert.equal(coordinateTracks(expanded, report), expanded);
  assert.equal(visits, 1);
  assert.equal(report.errors.length, 4);
});
