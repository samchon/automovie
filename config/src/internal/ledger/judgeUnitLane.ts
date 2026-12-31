import { describeUnits } from "./describeUnits.ts";
import type { IUnitRow } from "./IUnitRow";

interface IMember {
  folder: string;
  name: string;
  actual?: string;
  script?: string;
}

interface IReport {
  recap?: string;
  rows: IUnitRow[];
  collected: { file: string; cases: { id: string; test: string }[] }[];
}

/** Match tracked suites, collected cases and final verdicts independently of pnpm's exit code. */
export function judgeUnitLane(
  suite: string,
  expected: readonly IMember[],
  tracked: readonly string[],
  reports: ReadonlyMap<string, IReport>,
): string[] {
  const errors: string[] = [];
  if (!expected.length) errors.push("No member selected for " + suite);
  const unexpected = new Set(reports.keys());
  for (const { name, folder, actual, script } of expected) {
    const member = folder.split("/").at(-1)!;
    unexpected.delete(member);
    if (name !== actual) errors.push(`Expected ${name}, found ${actual ?? "no package"} in ${folder}`);
    if (!script?.trim()) errors.push(name + ": missing test script");
    const report = reports.get(member);
    if (!report) {
      errors.push(name + ": no unit ledger");
      continue;
    }
    const files = new Set(tracked.filter((file) =>
      file.startsWith(folder + "/") && /\.test\.[cm]?tsx?$/u.test(file),
    ).map((file) => file.slice(folder.length + 1)));
    const empty = suite === "rest" && WITHOUT_TESTS.has(name) && files.size === 0;
    if (!files.size && !empty) errors.push(name + ": no tracked tests");
    const selected = new Set<string>();
    const finished = new Set<string>();
    const collected = new Map<string, number>();
    const cases = new Map<string, string>();
    const seen = new Set<string>();
    for (const { file, cases: tests } of report.collected) {
      if (!files.has(file) || collected.has(file))
        errors.push(name + ": unexpected or repeated collection " + file);
      collected.set(file, tests.length);
      for (const { id, test } of tests) {
        const key = file + "#" + id;
        if (cases.has(key)) errors.push(name + ": repeated collection " + file + " > " + test);
        cases.set(key, file + " > " + test);
      }
    }
    for (const { file, id, test, state } of report.rows) {
      if (test === undefined) {
        const phase = state === "not run" ? selected : finished;
        if (!files.has(file) || phase.has(file))
          errors.push(`${name}: unexpected or repeated file ${file}`);
        phase.add(file);
        if (phase === finished && state !== "passed") errors.push(`${name}: ${state} ${file}`);
        if (state === "passed" && !collected.get(file))
          errors.push(name + ": no cases collected for " + file);
      } else {
        const key = file + "#" + id;
        const title = file + " > " + test;
        if (cases.get(key) !== title || seen.has(key) || !files.has(file))
          errors.push(`${name}: unexpected or repeated case ${title}`);
        seen.add(key);
        if (state !== "passed") errors.push(`${name}: ${state} ${title}`);
      }
    }
    for (const file of files)
      if (!selected.has(file) || !finished.has(file)) errors.push(name + ": missing result for " + file);
    for (const [key, title] of cases)
      if (!seen.has(key)) errors.push(name + ": missing case " + title);
    if (!empty && !seen.size) errors.push(name + ": no cases ran");
    const { recap } = describeUnits(report.rows);
    if (!recap.endsWith(" | 0 suite errors")) errors.push(name + ": " + recap);
    if (report.recap !== `passed | ${recap} | 0 unhandled errors`)
      errors.push(name + ": " + (report.recap ?? "no final ledger summary"));
  }
  for (const member of unexpected) errors.push("Unexpected unit member " + member);
  return errors;
}

const WITHOUT_TESTS = new Set(["@automovie/interface"]);
