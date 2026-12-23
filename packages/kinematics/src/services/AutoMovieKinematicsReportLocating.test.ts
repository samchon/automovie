import type { IAutoMovieStaging, IAutoMovieStagingReport } from "@automovie/interface";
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
});
