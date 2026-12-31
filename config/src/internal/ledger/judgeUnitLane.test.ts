import assert from "node:assert/strict";
import { test } from "vitest";

import type { IUnitRow } from "./IUnitRow";
import { describeUnits } from "./describeUnits.ts";
import { judgeUnitLane } from "./judgeUnitLane.ts";

function member(id: string) {
  const name = "@automovie/" + id;
  return { folder: "packages/" + id, name, actual: name, script: "vitest run" };
}

function summary(rows: IUnitRow[]): string {
  return "passed | " + describeUnits(rows).recap + " | 0 unhandled errors";
}

test("keeps the original refusal visible when a replacement passes in the same lane", () => {
  const owner = member("host");
  const original = "src/control.test.ts";
  const replacement = "src/replacement.test.ts";
  const tracked = [original, replacement].map((file) => owner.folder + "/" + file);
  const check = { id: "1", test: "rejects the out-of-range sample" };
  const done: IUnitRow[] = [
    { file: replacement, state: "not run" },
    { file: replacement, ...check, state: "passed" },
    { file: replacement, state: "passed" },
  ];
  const judge = (rows: IUnitRow[], controls: { file: string; cases: typeof check[] }[]) =>
    judgeUnitLane("rest", [owner], tracked, new Map([["host", {
      rows, collected: [...controls, { file: replacement, cases: [check] }], recap: summary(rows),
    }]]));
  const start: IUnitRow = { file: original, state: "not run" };
  const end: IUnitRow = { file: original, state: "passed" };
  const collected = [{ file: original, cases: [check] }];
  for (const controls of [[], [{ file: original, cases: [] }]])
    assert.deepEqual(judge([start, end, ...done], controls), [
      "@automovie/host: no cases collected for src/control.test.ts",
    ]);
  for (const state of ["failed", "not finished", "not run", "passed"] as const) {
    const rows = [start, { file: original, ...check, state }, end, ...done];
    assert.deepEqual(judge(rows, collected), state === "passed" ? [] : [
      `@automovie/host: ${state} src/control.test.ts > ${check.test}`,
    ]);
  }
  assert.deepEqual(judge([start, end, ...done], collected), [
    "@automovie/host: missing case src/control.test.ts > " + check.test,
  ]);
  assert.deepEqual(judge([start, { file: original, ...check, state: "passed" }, end, ...done], [
    { file: original, cases: [] }, ...collected,
  ]), ["@automovie/host: unexpected or repeated collection src/control.test.ts"]);
});

test("refuses a lane without a result", (): void => {
  const file = "src/run.test.ts";
  const cases = [{ id: "1", test: "fits" }, { id: "2", test: "fits" }];
  const rows: IUnitRow[] = [
    { file, state: "not run" },
    { file, ...cases[0]!, state: "passed" },
    { file, ...cases[1]!, state: "passed" },
    { file, state: "passed" },
  ];
  const report = { rows, collected: [{ file, cases }], recap: summary(rows) };
  const pair = [member("archetypes"), member("environments")];
  const tracked = pair.map(({ folder }) => folder + "/" + file);
  const reports = new Map([["archetypes", report], ["environments", report]]);
  const judge = (): string[] => judgeUnitLane("archetypes", pair, tracked, reports);
  assert.deepEqual(judge(), []);
  const first = pair[0]!;
  first.script = "";
  assert.match(judge().join(), /@automovie\/archetypes: missing test script/u);
  first.script = "vitest run";
  first.actual = "@automovie/renamed";
  assert.match(judge().join(), /@automovie\/archetypes.*@automovie\/renamed/u);
  first.actual = first.name;
  tracked.push("packages/environments/outside.test.ts");
  assert.match(judge().join(), /outside\.test\.ts/u);
  tracked.pop();
  for (const id of reports.keys()) {
    const failed: IUnitRow[] = rows.map((row) => row.id === "1" ? { ...row, state: "failed" } : row);
    reports.set(id, { ...report, rows: failed, recap: summary(failed) });
    assert.match(judge().join(), new RegExp(id + ": failed .*fits", "u"));
    reports.set(id, report);
  }
  assert.match(judgeUnitLane("rest", [member("film")], [], new Map()).join(), /film: no unit ledger/u);
  const human = new Map([["human", { rows, collected: report.collected }]]);
  assert.match(judgeUnitLane("human", [member("human")], ["packages/human/" + file], human).join(),
    /human: no final ledger summary/u);
  assert.match(judgeUnitLane("absent", [], [], new Map()).join(), /absent/u);
  for (const changed of [
    rows.filter(({ id }) => id !== "2"),
    [...rows, { ...rows[1]!, id: "3" }],
    [...rows, rows[1]!],
  ]) {
    reports.set("archetypes", { ...report, rows: changed, recap: summary(changed) });
    assert.match(judge().join(), /case .*fits/u);
  }
  const empty = { rows: [], collected: [], recap: summary([]) };
  assert.deepEqual(judgeUnitLane("rest", [member("interface")], [],
    new Map([["interface", empty]])), []);
  assert.match(judgeUnitLane("rest", [member("film")], [],
    new Map([["film", empty]])).join(), /film: no tracked tests/u);
});
