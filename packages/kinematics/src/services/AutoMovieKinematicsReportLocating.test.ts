import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerRegistry,
  IAutoMovieStaging,
  IAutoMovieStagingInstant,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { atMoment } from "../internal/test/trial/atMoment";
import { meetAt } from "../internal/test/trial/meetAt";
import { onBody } from "../internal/test/trial/onBody";
import { spanOf } from "../internal/test/trial/spanOf";
import { AutoMovieKinematicsReportLocating } from "./AutoMovieKinematicsReportLocating";

describe("The place of a statement in the source", (): void => {
  const staged: IAutoMovieStaging = {
    ...EXCAVATOR_DIGS_STAGING,
    statements: EXCAVATOR_DIGS_STAGING.statements.map((one, index) => ({ ...one, location: { file: "digs.ts", line: 10 + index, column: 1 } })),
  };
  const statements = staged.statements;
  const report = (ids: readonly string[]): IAutoMovieStagingReport => ({
    type: "staging-report", staging: staged.id, motion: "motion",
    statements: ids.map((id) => ({ statement: { path: [id], passes: [] }, location: { file: "old.ts", line: 1, column: 1 }, answers: [], unread: [], assumed: [], removed: null })),
    asked: [], corrections: null, limits: [], pairs: [], comfort: null, rounds: [],
  });

  test("only direct children of an accepted run inherit its scope and authored locations win", () => {
    const location = { file: "turn.ts", line: 2, column: 1 };
    const authored = { ...location, line: 4 };
    const run = { begin: "begin", end: "end", id: "keys", body: "panel", of: "hinge", from: 0, to: 45, duration: 1 };
    const paths = [["move", "keys"], ["move", "end"], ["move", "keys", "end"], ["other", "keys"], ["keys"]];
    const before = { ...report([]), statements: paths.map((path) => ({
      ...report(["old"]).statements[0]!, statement: { path, passes: [] },
    })) };
    const locate = (duration: number, id: string, shadow: boolean, share = 0.25) =>
      AutoMovieKinematicsReportLocating.locate({ report: before, staging: {
        ...staged, statements: [
          { type: "group", id: "move", location,
            ...(id && { run: { ...run, duration, id, ramp: { seconds: 0.1, share } } }), statements: [
            { type: "instant", id: "begin" },
            ...(shadow ? [{ type: "instant" as const, id: "end", location: authored }] : []),
          ] },
          { type: "group", id: "other", statements: [] },
        ],
      } });
    const cold = locate(1, "keys", false);
    assert.deepEqual(refuseStaged(cold).map(({ segments }) => segments[2]), [2, 3, 4]);
    assert.deepEqual(cold.value.statements.map((row) => row.location?.line), [2, 2, 1, 1, 1]);
    assert.deepEqual(refuseStaged(locate(1, "changed", false)).map(({ segments }) => segments[2]), [0, 2, 3, 4]);
    assert.deepEqual(refuseStaged(locate(0, "keys", false)).map(({ segments }) => segments[2]), [0, 1, 2, 3, 4]);
    for (const invalid of [locate(1, "", false), locate(1, "keys", false, 0.5)]) {
      assert.deepEqual(refuseStaged(invalid).map(({ segments }) => segments[2]), [0, 1, 2, 3, 4]);
      assert.equal(invalid.value, before);
    }
    assert.deepEqual(locate(1, "keys", true).value.statements[1]!.location, authored);
    assert.deepEqual(locate(1, "keys", false), cold);
  });

  test("coordinate tracks inherit their source only at the declared paths and ordinals", (): void => {
    const location: IAutoMovieCompilerLocation = { file: "series.ts", line: 21, column: 7 };
    let reads: number = 0;
    const staging: IAutoMovieStaging = {
      ...staged, statements: [{
        type: "group", id: "move", location,
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "group", id: "active", statements: [] },
          { type: "group", id: "other", statements: [] },
        ],
        tracks: {
          body: "a", from: "start", end: "done", into: "active", prefix: "axis", ramp: 0,
          source: {
            type: "intervals", change: 0.1, owns: [{ of: "x", value: 0 }],
            shapes: { low: [{ of: "x", value: 1 }, { of: "y", get value(): number { ++reads; return 2; } }] },
            cues: [{ shape: "low", begin: 0, end: 1 }],
          },
        },
      }],
    };
    const paths: readonly string[][] = [
      ["done"], ["active", "axis0"], ["active", "axis1"],
      ["active", "axis2"], ["active", "axis01"], ["other", "axis0"], ["axis0", "active"],
      ["active", "wrong0"], ["active", "done"], ["active", "axis1", "extra"],
    ];
    const before: IAutoMovieStagingReport = {
      ...report([]), statements: paths.map((path: string[]): IAutoMovieStagingReportStatement => ({
        ...report(["move"]).statements[0]!, statement: { path: ["move", ...path], passes: [] },
      })),
    };
    const result: IAutoMovieStagingResult<IAutoMovieStagingReport, IAutoMovieStagingReport> = AutoMovieKinematicsReportLocating.locate({ staging, report: before });
    assert.deepEqual(refuseStaged(result).map(({ segments }: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>): string | number | undefined => segments[2]), [3, 4, 5, 6, 7, 8, 9]);
    assert.deepEqual(result.value.statements, before.statements.map((row: IAutoMovieStagingReportStatement, index: number): IAutoMovieStagingReportStatement => index < 3 ? { ...row, location } : row));
    assert.equal(reads, 0);
  });

  test("a generated hold keeps its address and takes the location of its sticking or solid meeting", (): void => {
    const location = { file: "current.ts", line: 21, column: 7 };
    const meeting = {
      type: "meeting", id: "join", location, during: spanOf(atMoment("begin")),
      a: { bodies: ["one"] }, b: { bodies: ["other"] }, law: { type: "stick" },
    } as const;
    const staging: IAutoMovieStaging = {
      ...staged, statements: [{
        type: "group", id: "stage",
        statements: [meeting, { ...meeting, id: "pass", law: { type: "pass" } }, { ...meeting, id: "stop", law: { type: "solid" } }],
      }],
    };
    const rows = [
      ["join", "touch-0"], ["join", "touch-12"], ["stop", "touch-3"],
      ["pass", "touch-0"], ["join", "touch-01"], ["join", "touch-1", "lost"], ["lost", "touch-0"],
    ];
    const before: IAutoMovieStagingReport = {
      ...report([]), statements: rows.map((row) => ({
        ...report(["stage"]).statements[0]!, statement: { path: ["stage", ...row], passes: [] },
      })),
    };
    const result: IAutoMovieStagingResult<IAutoMovieStagingReport, IAutoMovieStagingReport> = AutoMovieKinematicsReportLocating.locate({ staging, report: before });
    const errors = refuseStaged(result);
    assert.deepEqual(errors.map(({ segments }) => segments[2]), [3, 4, 5, 6]);
    assert.deepEqual(result.value.statements, before.statements.map((row, index) =>
      index < 3 ? { ...row, location } : row));
    assert.equal(before.statements[0]!.location?.file, "old.ts");
  });

  test("an authored ordinal wins and only a generated child of a sticking law inherits its location", (): void => {
    const location = { file: "machine.ts", line: 88, column: 3 };
    const staging: IAutoMovieStaging = {
      ...staged,
      statements: [{
        type: "group", id: "assembly", statements: [
          { type: "instant", id: "touch-7", location },
          {
            type: "meeting", id: "touch-2", during: spanOf(atMoment("touch-7")),
            a: { bodies: ["roller"] }, b: { bodies: ["plate"] }, law: { type: "stick" },
          },
        ],
      }],
    };
    const paths: readonly string[][] = [
      ["touch-7"], ["touch-2", "touch-17"], ["touch-2", "touch--1"],
      ["touch-2", "touch-1e1"], ["touch-7", "touch-0"], ["touch-2", "touch-"],
    ];
    const before: IAutoMovieStagingReport = {
      ...report([]),
      statements: paths.map((path: string[]): IAutoMovieStagingReportStatement => ({
        ...report(["assembly"]).statements[0]!,
        statement: { path: ["assembly", ...path], passes: [] },
      })),
    };
    const result: IAutoMovieStagingResult<IAutoMovieStagingReport, IAutoMovieStagingReport> = AutoMovieKinematicsReportLocating.locate({ staging, report: before });
    assert.deepEqual(refuseStaged(result).map(({ segments }: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>): string | number | undefined => segments[2]), [2, 3, 4, 5]);
    const [authored, generated, ...others] = result.value.statements;
    assert.deepEqual(authored, { ...before.statements[0], location });
    const { location: _old, ...unlocated } = before.statements[1]!;
    assert.deepEqual(generated, unlocated);
    assert.deepEqual(others, before.statements.slice(2));
  });

  test("a relation has as many parts as exclusions, and any number of them where one comes every pass", (): void => {
    const location = { file: "set.ts", line: 4, column: 3 };
    const lifted = { type: "interval", from: atMoment("lift"), to: atMoment("land") } as const;
    const relation = (id: string, every?: string) => ({
      ...meetAt(id, spanOf(atMoment("begin")), onBody("floor"), onBody("foot")),
      location, except: [{ ...lifted, ...(every === undefined ? {} : { every }) }],
    });
    const staging: IAutoMovieStaging = { ...staged, statements: [relation("once"), relation("often", "steps")] };
    const paths: readonly string[][] = [["once", "1"], ["often", "1"], ["often", "9"], ["once", "2"], ["often", "0"], ["often", "01"]];
    const before: IAutoMovieStagingReport = {
      ...report([]), statements: paths.map((path: string[]): IAutoMovieStagingReportStatement => ({
        ...report(["once"]).statements[0]!, statement: { path, passes: [] },
      })),
    };
    const result: IAutoMovieStagingResult<IAutoMovieStagingReport, IAutoMovieStagingReport> = AutoMovieKinematicsReportLocating.locate({ staging, report: before });
    assert.deepEqual(refuseStaged(result).map(({ segments }) => segments[2]), [3, 4, 5]);
    assert.deepEqual(result.value.statements, before.statements.map((row, index) => (index < 3 ? { ...row, location } : row)));
  });

  test("a moved line reaches the report and changes nothing else", (): void => {
    const moved: IAutoMovieStaging = {
      ...staged,
      statements: statements.map((one) => ({ ...one, location: { ...one.location!, line: one.location!.line + 7 } })),
    };
    const before: IAutoMovieStagingReport = report(statements.map((one) => one.id));
    const after: IAutoMovieStagingReport = acceptStaged(AutoMovieKinematicsReportLocating.locate({ report: before, staging: moved }));
    assert.deepEqual(after.statements.map((one) => one.location), moved.statements.map((one) => one.location));
    assert.deepEqual({ ...after, statements: [] }, { ...before, statements: [] });
    assert.equal(before.statements[0]?.location?.file, "old.ts");
  });

  test("a statement that is gone is named, and its entry keeps its place", (): void => {
    const kept: string = statements[0]!.id;
    const answer = AutoMovieKinematicsReportLocating.locate({ report: report(["gone", kept]), staging: staged });
    const errors = refuseStaged(answer);
    assert.equal(errors.length, 1);
    assert.match(errors[0]?.reason ?? "", /gone/);
    assert.deepEqual(answer.value.statements[0], report(["gone"]).statements[0]);
    assert.deepEqual(answer.value.statements[1]?.location, statements[0]!.location);
  });

  test("ids lead through groups, cycles and choices, and passes change nothing", (): void => {
    const place = (line: number): IAutoMovieCompilerLocation => ({ file: "now.ts", line, column: 1 });
    const instant = (id: string, line: number): IAutoMovieStagingInstant => ({ type: "instant", id, location: place(line) });
    const staging: IAutoMovieStaging = {
      ...EXCAVATOR_DIGS_STAGING,
      statements: [
        instant("meet", 1),
        { type: "group", id: "first", location: place(2), statements: [instant("meet", 3)] },
        {
          type: "cycle", id: "rounds", location: place(4), from: { type: "instant", id: "meet" },
          until: { type: "passes", count: 3 }, period: {},
          members: [
            { phase: 0, statements: [instant("near", 5)] },
            { phase: 0.5, statements: [{ type: "group", id: "first", location: place(6), statements: [instant("meet", 7)] }] },
          ],
        },
        {
          type: "choice", id: "either", location: place(8), at: { type: "instant", id: "meet" },
          groups: [{ id: "one", statements: [instant("taken", 9)] }, { id: "two", statements: [instant("other", 10), instant("two", 11)] }],
        },
      ],
    };
    const rows: readonly (readonly [readonly string[], readonly number[], number])[] = [
      [["meet"], [], 1],
      [["first", "meet"], [], 3],
      [["rounds", "near"], [2], 5],
      [["rounds", "first", "meet"], [0], 7],
      [["either"], [], 8],
      [["either", "one", "taken"], [], 9],
      [["either", "other"], [], 10],
      [["either", "two", "two"], [], 11],
    ];
    const before: IAutoMovieStagingReport = {
      ...report([]),
      statements: rows.map(([path, passes]) => ({ ...report(["meet"]).statements[0]!, statement: { path, passes } })),
    };
    const after: IAutoMovieStagingReport = acceptStaged(AutoMovieKinematicsReportLocating.locate({ report: before, staging }));
    assert.deepEqual(after.statements.map((one) => one.location?.line), rows.map(([, , line]) => line));
    assert.deepEqual(after.statements.map((one) => one.statement), before.statements.map((one) => one.statement));
    for (const path of [["first", "near"], ["rounds", "meet"], ["meet", "meet"], ["either", "one", "other"]])
      assert.match(
        refuseStaged(AutoMovieKinematicsReportLocating.locate({
          report: { ...before, statements: [{ ...before.statements[0]!, statement: { path, passes: [] } }] }, staging,
        }))[0]?.reason ?? "",
        new RegExp(path.join("/"), "u"),
      );
  });

  test("a report of another staging is told, and its equal names get their places", (): void => {
    const answer = AutoMovieKinematicsReportLocating.locate({
      report: { ...report([statements[0]!.id]), staging: "another" }, staging: staged,
    });
    assert.match(refuseStaged(answer)[0]?.reason ?? "", /another/);
    assert.equal(answer.value.staging, "another");
    assert.deepEqual(answer.value.statements[0]?.location, statements[0]!.location);
  });

  test("locationOf skips unmatched entries, memoizes repeated statements, and returns report by identity when locations match", (): void => {
    const id = statements[0]!.id;
    const custom: IAutoMovieCompilerLocation = { file: "ext.ts", line: 77, column: 2 };
    let calls: number = 0;
    const before = report([id, id, "missing-stmt"]);
    const located = AutoMovieKinematicsReportLocating.locate({
      staging: staged,
      report: before,
      locationOf: () => {
        ++calls;
        return custom;
      },
    });
    assert.equal(calls, 1);
    assert.equal(located.success, false);
    assert.equal(located.value.statements[0]?.location, custom);
    assert.equal(located.value.statements[1]?.location, custom);
    assert.equal(located.value.statements[2]?.location, before.statements[2]?.location);

    // Unmatched-only report makes zero locationOf calls.
    let missCalls: number = 0;
    const missed = AutoMovieKinematicsReportLocating.locate({
      staging: staged,
      report: report(["only-missing"]),
      locationOf: () => {
        ++missCalls;
        return custom;
      },
    });
    assert.equal(missed.success, false);
    assert.equal(missCalls, 0);

    // Matching locations return the original report object unchanged by identity across edit and restore.
    const clean = acceptStaged(AutoMovieKinematicsReportLocating.locate({
      staging: staged,
      report: report([id]),
    }));
    const same = acceptStaged(AutoMovieKinematicsReportLocating.locate({
      staging: staged,
      report: clean,
    }));
    assert.equal(same, clean);
  });
});
