import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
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

import { readStaged } from "../test/readStaged";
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
  const report: AutoMovieGeometryRigReadingOperations.IReadingReport = AutoMovieGeometryRigReadingOperations.openReport("bindings");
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

test("joint bindings lower authored IWindow profiles via shared Geometry lowering and reject invalid windows", (): void => {
  const drive: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["track"], joint: "progress" };
  const follower: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["gate"], joint: "lift" };
  const members: IAutoMovieStagingBindings["members"] = [
    { joint: drive, as: { type: "coordinate", coordinate: { body: "walker", of: "upper-0" } } },
    { joint: follower, as: { type: "coordinate", coordinate: { body: "walker", of: "lower-0" } } },
  ];
  const makeGroup = (couplings: readonly IAutoMovieEnvironmentCoupling[]): IAutoMovieStagingGroup => ({
    type: "group",
    id: "window-series",
    bindings: { prefix: "win", during: spanOf(atMoment("begin")), members, couplings },
    statements: [],
  });

  // Positive control: IWindow lowers to 4-row numeric table and preserves count?: true and signed factors.
  const okReport = AutoMovieGeometryRigReadingOperations.openReport("window-ok");
  const okExpanded = coordinateTracks(
    stageSixLegged([
      makeGroup([
        {
          type: "sum",
          range: { least: 0, most: 1 },
          terms: [
            { coordinate: drive, factor: 2, count: true, table: { halfWidth: 4, plateau: 0.5 } },
            { coordinate: follower, factor: -1.5 },
          ],
        },
      ]),
    ]),
    okReport,
  );
  assert.deepEqual(okReport.errors, []);
  const okGroup = okExpanded.statements[0]!;
  assert.ok(okGroup.type === "group");
  const okTie = okGroup.statements[0]!;
  assert.ok(okTie.type === "coupling" && okTie.tie.type === "sum");
  assert.deepEqual(okTie.tie.terms[0]!.table, {
    rows: [
      { at: -4, value: 0 },
      { at: -2, value: 1 },
      { at: 2, value: 1 },
      { at: 4, value: 0 },
    ],
  });
  assert.equal(okTie.tie.terms[0]!.count, true);
  assert.equal(okTie.tie.terms[1]!.factor, -1.5);

  // Negative controls: invalid IWindow (plateau out of (0,1), repeats on window, dual rows+window) reports exact paths and drops only bad ties.
  const badReport = AutoMovieGeometryRigReadingOperations.openReport("window-bad");
  const badExpanded = coordinateTracks(
    stageSixLegged([
      makeGroup([
        {
          type: "sum",
          range: { least: 0, most: 1 },
          terms: [{ coordinate: drive, factor: 1, table: { halfWidth: 2, plateau: 1 } }],
        },
        {
          type: "sum",
          range: { least: 0, most: 1 },
          terms: [
            {
              coordinate: drive,
              factor: 1,
              table: { halfWidth: 2, plateau: 0.5, repeats: true } as unknown as IAutoMovieEnvironmentCoupling.IWindow,
            },
          ],
        },
        {
          type: "sum",
          range: { least: 0, most: 1 },
          terms: [{ coordinate: drive, factor: 1, table: { halfWidth: 2, plateau: 0.5 } }],
        },
      ]),
    ]),
    badReport,
  );
  const badGroup = badExpanded.statements[0]!;
  assert.ok(badGroup.type === "group");
  assert.deepEqual(badGroup.statements.map((s) => s.id), ["win2"]);
  assert.deepEqual(
    badReport.errors.map(({ kind, segments }) => [kind, segments.join(".")]),
    [
      ["range", "statements.0.bindings.couplings.0.terms.0.table.plateau"],
      ["range", "statements.0.bindings.couplings.1.terms.0.table.repeats"],
    ],
  );

  // Staging-level coupling statement enforces ITerm.count?: true positive safe-integer factor and preserves signed factors when omitted.
  const startStmt: IAutoMovieStagingStatement = { type: "instant", id: "start", at: { type: "second", second: 0 } };
  const endStmt: IAutoMovieStagingStatement = { type: "instant", id: "end", at: { type: "second", second: 1 } };
  const couplingStmt = (factor: number, count?: true): IAutoMovieStagingStatement => ({
    type: "coupling",
    id: "counted",
    during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
    tie: {
      type: "sum",
      range: { least: -1000, most: 1000 },
      terms: [
        { coordinate: { type: "coordinate", coordinate: { body: "walker", of: "upper-0" } }, factor, ...(count ? { count } : {}) },
        { coordinate: { type: "coordinate", coordinate: { body: "walker", of: "lower-0" } }, factor: -2.5 },
      ],
    },
  });
  const okCounted = readStaged(stageSixLegged([startStmt, endStmt, couplingStmt(3, true)]));
  assert.equal(okCounted.success, true, JSON.stringify(okCounted.success ? [] : okCounted.errors));
  const okSigned = readStaged(stageSixLegged([startStmt, endStmt, couplingStmt(-3.5)]));
  assert.equal(okSigned.success, true, JSON.stringify(okSigned.success ? [] : okSigned.errors));
  for (const invalid of [0, -2, 1.5, Number.MAX_SAFE_INTEGER + 1, Infinity, Number.NaN]) {
    const refused = readStaged(stageSixLegged([startStmt, endStmt, couplingStmt(invalid, true)]));
    assert.equal(refused.success, false);
    assert.ok(
      refused.errors.some(
        (err) => err.kind === "range" && err.segments.join(".") === "statements.2.tie.terms.0.factor",
      ),
      `Expected range error at statements.2.tie.terms.0.factor for ${invalid}`,
    );
  }
});
