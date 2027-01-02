import assert from "node:assert/strict";
import { test } from "vitest";

import type { IUnitStep } from "./IUnitStep";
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

test("three workers restore one failure and two timeouts without concealing real duplicates", () => {
  const owner = member("archetypes");
  const file = "src/glove.test.ts";
  const first = { attempt: 1, worker: 31 };
  const second = { attempt: 2, worker: 47 };
  const third = { attempt: 3, worker: 53 };
  const failed = { id: "a", test: "seam" };
  const left = { id: "b", test: "left" };
  const right = { id: "c", test: "right" };
  const cases = [failed, left, right];
  const collected = [first, second, third].map((reporter) => ({ file, reporter, cases }));
  const steps: IUnitStep[] = [
    { file, ...first, id: "a", name: "seam", phase: "body", at: 1, enteredAt: 1 },
    { file, ...first, name: "hooks", phase: "hooks", at: 2,
      finished: { id: "a", name: "seam", state: "fail", data: "" } },
    { file, ...first, id: "b", name: "left", phase: "body", at: 3, enteredAt: 3 },
    { file, ...second, id: "a", name: "seam", phase: "restored", at: 20 },
    { file, ...second, id: "b", name: "left", phase: "stopped", at: 21 },
    { file, ...second, id: "c", name: "right", phase: "body", at: 22, enteredAt: 22 },
    { file, ...third, id: "a", name: "seam", phase: "restored", at: 40 },
    { file, ...third, id: "b", name: "left", phase: "stopped", at: 41 },
    { file, ...third, id: "c", name: "right", phase: "stopped", at: 42 },
  ];
  const timeout = (reporter: typeof first, enteredAt: number): IUnitRow["stop"] => ({
    ...reporter, phase: "body", kind: "step", enteredAt, limitMs: 10, elapsedMs: 10, deadline: enteredAt + 10,
  });
  const failure: IUnitRow = { file, ...failed, state: "failed", ms: 1, reason: "broken seam" };
  const rows: IUnitRow[] = [
    { file, state: "not run" },
    { ...failure, reporter: first },
    { file, ...left, state: "not finished", stop: timeout(first, 3) },
    { ...failure, reporter: second },
    { file, ...left, state: "not finished", reporter: second },
    { file, ...right, state: "not finished", stop: timeout(second, 22) },
    { ...failure, reporter: third },
    { file, ...left, state: "not finished", reporter: third },
    { file, ...right, state: "not finished", reporter: third },
    { file, state: "failed" },
  ];
  function judge(verdicts = rows, history = steps, registrations = collected): string[] {
    return judgeUnitLane("archetypes", [owner], [owner.folder + "/" + file],
      new Map([["archetypes", {
        rows: verdicts, steps: history, collected: registrations, recap: summary(verdicts),
      }]]));
  }
  const expected = [
    "@automovie/archetypes: failed src/glove.test.ts > seam",
    "@automovie/archetypes: not finished src/glove.test.ts > left",
    "@automovie/archetypes: not finished src/glove.test.ts > right",
    "@automovie/archetypes: failed src/glove.test.ts",
  ];
  assert.deepEqual(judge(), expected);
  assert.deepEqual(judge(rows.filter((row) => row.reporter !== second)), expected);
  for (const extra of [
    { ...failure, reporter: third },
    { ...failure, reporter: { ...third, worker: 99 } },
    { ...failure, reporter: first },
    failure,
  ]) assert.ok(judge([...rows, extra]).includes("@automovie/archetypes: unexpected or repeated case " + file + " > seam"));
  for (const change of [{ reason: "other" }, { ms: 2 }, { state: "passed" as const }]) {
    const altered = rows.map((row) => row.id === "a" && row.reporter === third ? { ...row, ...change } : row);
    assert.match(judge(altered).join(), /repeated case .*seam/u);
  }
  assert.match(judge(rows, steps, [...collected, collected[2]!]).join(), /repeated collection/u);
  assert.match(judge(rows, steps, collected.map((entry) =>
    entry.reporter === third ? { ...entry, cases: [...cases].reverse() } : entry)).join(), /repeated collection/u);
  for (const change of [{ worker: 99 }, { enteredAt: 4 }, { phase: "test" as const }])
    assert.match(judge(rows, steps.map((step) => step.at === 3 ? { ...step, ...change } : step)).join(),
      /repeated collection/u);
  assert.match(judge(rows, steps.filter((step) => step.at !== 20)).join(), /repeated case .*seam/u);
  assert.match(judge(rows, [...steps, steps[1]!]).join(), /repeated terminal callback/u);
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

test("a restored failure, an interrupted body and an unentered case keep distinct missing identities", () => {
  const file = "src/transfer.test.ts";
  const cases = ["down", "front", "hands"].map((test, i) => ({ test, id: String(i) }));
  const rows: IUnitRow[] = [{ file, state: "not run" }, { file, state: "failed" }];
  const owner = member("motions");
  const errors = judgeUnitLane("motions", [owner], [owner.folder + "/" + file],
    new Map([["motions", {
      rows, collected: [{ file, cases }], steps: [
        { file, id: "0", name: "down", phase: "body", at: 1, attempt: 1 },
        { file, name: "hooks", phase: "hooks", at: 2, attempt: 1,
          finished: { id: "0", name: "down", state: "fail", data: "" } },
        { file, id: "0", name: "down", worker: 12, phase: "restored", at: 3, attempt: 2 },
        { file, id: "1", name: "front", phase: "body", at: 4, attempt: 2 },
      ] satisfies IUnitStep[],
    }]]));
  assert.deepEqual(errors.filter((line) => line.includes("missing case")), [
    "@automovie/motions: missing case src/transfer.test.ts > down [src/transfer.test.ts#0, attempt 1, finished fail, restored attempt 2, worker 12]",
    "@automovie/motions: missing case src/transfer.test.ts > front [src/transfer.test.ts#1, attempt 2]",
    "@automovie/motions: missing case src/transfer.test.ts > hands [src/transfer.test.ts#2, no recorded body]",
  ]);
});

test("a successful file and a later pass cannot hide a finished failed callback", () => {
  const owner = member("motions");
  const file = "src/actions.test.ts";
  const task = { id: "1141600766_0_0", test: "guard" };
  const rows: IUnitRow[] = [
    { file, state: "not run" },
    { file, ...task, state: "passed" },
    { file, state: "passed" },
  ];
  const errors = judgeUnitLane("motions", [owner], [owner.folder + "/" + file],
    new Map([["motions", {
      rows, collected: [{ file, cases: [task] }], recap: summary(rows), steps: [
        { file, id: task.id, name: task.test, worker: 3471, attempt: 1, phase: "body", at: 1 },
        { file, name: "hooks", worker: 3471, attempt: 1, phase: "hooks", at: 2,
          finished: { id: task.id, name: task.test, state: "fail", data: "" } },
      ] satisfies IUnitStep[],
    }]]));
  assert.deepEqual(errors, ["@automovie/motions: failed callback reported as passed src/actions.test.ts#1141600766_0_0"]);
});

test("a renamed callback with the same id cannot satisfy a different collected title", () => {
  const file = "src/transfer.test.ts";
  const task = { id: "1765996006_0_0", test: "down" };
  const owner = member("motions");
  const rows: IUnitRow[] = [{ file, state: "not run" }, { file, ...task, state: "passed" }, { file, state: "passed" }];
  const steps: IUnitStep[] = [
    { file, name: "up", id: task.id, worker: 3196, attempt: 1, phase: "body", at: 1 },
    { file, name: "hooks", worker: 3196, attempt: 1, phase: "hooks", at: 2,
      finished: { id: task.id, name: "up", state: "pass", data: "" } },
  ];
  assert.deepEqual(judgeUnitLane("motions", [owner], [owner.folder + "/" + file],
    new Map([["motions", { rows, steps, collected: [{ file, cases: [task] }], recap: summary(rows) }]])), [
    "@automovie/motions: mismatched attempt src/transfer.test.ts#1765996006_0_0 > up",
    "@automovie/motions: mismatched terminal src/transfer.test.ts#1765996006_0_0 > up",
  ]);
  for (const mismatch of [{ worker: 3197 }, { attempt: 2 }]) {
    const paired: IUnitStep[] = [
      { ...steps[0]!, name: task.test },
      { ...steps[1]!, ...mismatch, finished: { ...steps[1]!.finished!, name: task.test } },
    ];
    assert.deepEqual(judgeUnitLane("motions", [owner], [owner.folder + "/" + file],
      new Map([["motions", { rows, steps: paired, collected: [{ file, cases: [task] }], recap: summary(rows) }]])), [
      "@automovie/motions: callback from another worker or attempt src/transfer.test.ts#1765996006_0_0",
    ]);
  }
});
