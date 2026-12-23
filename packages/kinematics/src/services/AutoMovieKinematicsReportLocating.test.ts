import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStaging,
  IAutoMovieStagingInstant,
  IAutoMovieStagingReport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsReportLocating } from "./AutoMovieKinematicsReportLocating";

describe("The place of a statement in the source", (): void => {
  const statements = EXCAVATOR_DIGS_STAGING.statements;
  const report = (ids: readonly string[]): IAutoMovieStagingReport => ({
    type: "staging-report", staging: EXCAVATOR_DIGS_STAGING.id, motion: "motion",
    statements: ids.map((id) => ({ statement: { path: [id], passes: [] }, location: { file: "old.ts", line: 1, column: 1 }, answers: [], unread: [], assumed: [], removed: null })),
    corrections: [], limits: [], pairs: [], comfort: [], rounds: [],
  });

  test("a moved line reaches the report and changes nothing else", (): void => {
    const moved: IAutoMovieStaging = {
      ...EXCAVATOR_DIGS_STAGING,
      statements: statements.map((one) => ({ ...one, location: { ...one.location, line: one.location.line + 7 } })),
    };
    const before: IAutoMovieStagingReport = report(statements.map((one) => one.id));
    const after: IAutoMovieStagingReport = acceptStaged(AutoMovieKinematicsReportLocating.locate({ report: before, staging: moved }));
    assert.deepEqual(after.statements.map((one) => one.location), moved.statements.map((one) => one.location));
    assert.deepEqual({ ...after, statements: [] }, { ...before, statements: [] });
    assert.equal(before.statements[0]?.location.file, "old.ts");
  });

  test("a statement that is gone is refused with its name", (): void => {
    const [error] = refuseStaged(AutoMovieKinematicsReportLocating.locate({ report: report(["gone"]), staging: EXCAVATOR_DIGS_STAGING }));
    assert.match(error?.reason ?? "", /gone/);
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
    assert.deepEqual(after.statements.map((one) => one.location.line), rows.map(([, , line]) => line));
    assert.deepEqual(after.statements.map((one) => one.statement), before.statements.map((one) => one.statement));
    for (const path of [["first", "near"], ["rounds", "meet"], ["meet", "meet"], ["either", "one", "other"]])
      assert.match(
        refuseStaged(AutoMovieKinematicsReportLocating.locate({
          report: { ...before, statements: [{ ...before.statements[0]!, statement: { path, passes: [] } }] }, staging,
        }))[0]?.reason ?? "",
        new RegExp(path.join("/"), "u"),
      );
  });

  test("a report of another staging is refused", (): void => {
    const [error] = refuseStaged(AutoMovieKinematicsReportLocating.locate({
      report: { ...report([]), staging: "another" }, staging: EXCAVATOR_DIGS_STAGING,
    }));
    assert.match(error?.reason ?? "", /another/);
  });
});
