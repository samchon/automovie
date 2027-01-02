import { describeUnits } from "./describeUnits.ts";
import type { IUnitRow } from "./IUnitRow";
import type { IUnitStep } from "./IUnitStep";

interface IMember {
  folder: string;
  name: string;
  actual?: string;
  script?: string;
}

interface IReport {
  recap?: string;
  steps?: readonly IUnitStep[];
  rows: IUnitRow[];
  collected: { file: string; reporter?: IUnitRow["reporter"]; cases: { id: string; test: string }[] }[];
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
    const seen = new Map<string, IUnitRow>();
    const replay = replacementAttempts(report);
    for (const collection of report.collected) {
      const { file, cases: tests } = collection;
      if (replay.collections.has(collection)) continue;
      if (!files.has(file) || collected.has(file))
        errors.push(name + ": unexpected or repeated collection " + file);
      collected.set(file, tests.length);
      for (const { id, test } of tests) {
        const key = file + "#" + id;
        if (cases.has(key)) errors.push(name + ": repeated collection " + file + " > " + test);
        cases.set(key, file + " > " + test);
      }
    }
    for (const row of report.rows) {
      const { file, id, test, state } = row;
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
        const prior = seen.get(key);
        const restored = prior !== undefined && replay.repeated(prior, row);
        if (cases.get(key) !== title || !files.has(file) || (prior && !restored))
          errors.push(`${name}: unexpected or repeated case ${title}`);
        seen.set(key, row);
        // The first failure still fails the lane. Its replay isn't a second failure.
        if (state !== "passed" && !restored) errors.push(`${name}: ${state} ${title}`);
      }
    }
    for (const file of files)
      if (!selected.has(file) || !finished.has(file)) errors.push(name + ": missing result for " + file);
    const started = new Map<string, IUnitStep>();
    const latest = new Map<string, IUnitStep>();
    const history = new Map<string, string[]>();
    const failed = new Set<string>();
    const ended = new Map<string, string>();
    for (const step of report.steps ?? []) {
      const identity = step.file + "#" + step.id;
      if (step.phase === "body" || step.phase === "restored" || step.phase === "stopped") {
        const title = step.file + " > " + step.name;
        if (cases.get(identity) !== title) {
          errors.push(name + ": mismatched attempt " + identity + " > " + step.name);
          continue;
        }
        const prior = started.get(identity);
        if (step.phase === "body") latest.set(identity, step);
        if (step.phase === "body" && !prior) started.set(identity, step);
        else {
          const trail = history.get(identity) ?? [];
          trail.push(step.phase + " attempt " + step.attempt + ", worker " + step.worker);
          history.set(identity, trail);
        }
      }
      const terminal = step.finished;
      if (!terminal?.state) continue;
      const key = step.file + "#" + terminal.id;
      if (cases.get(key) !== step.file + " > " + terminal.name) {
        errors.push(name + ": mismatched terminal " + key + " > " + terminal.name);
        continue;
      }
      const body = latest.get(key);
      if (body && (body.worker !== step.worker || body.attempt !== step.attempt))
        errors.push(name + ": callback from another worker or attempt " + key);
      if (terminal.state === "fail") failed.add(key);
      if (ended.has(key))
        errors.push(name + (ended.get(key) === terminal.state
          ? ": repeated terminal callback " : ": conflicting callback outcomes ") + key);
      ended.set(key, terminal.state);
    }
    if (ended.size)
      for (const row of report.rows)
        if (row.test !== undefined && row.state === "passed" && failed.has(row.file + "#" + row.id))
          errors.push(name + ": failed callback reported as passed " + row.file + "#" + row.id);
    for (const [key, title] of cases) {
      if (seen.has(key)) continue;
      const entry = started.get(key);
      const attempt = entry?.attempt;
      const result = failed.has(key) ? "fail" : ended.get(key);
      const detail = !report.steps ? "" : " [" + key + ", " +
        (attempt === undefined ? "no recorded body" : "attempt " + attempt) +
        (entry?.worker === undefined ? "" : ", worker " + entry.worker) +
        (result === undefined ? "" : ", finished " + result) +
        (history.has(key) ? ", " + history.get(key)!.join(", ") : "") + "]";
      errors.push(name + ": missing case " + title + detail);
    }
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

/** A pool stop remains fatal. Only the reporting of that same interruption
 * and of already finished callbacks can recur on the replacement worker. */
function replacementAttempts(report: IReport) {
  type Collection = IReport["collected"][number];
  interface Attempt {
    worker: number;
    collection: Collection;
    stop?: IUnitRow;
    stopped: Map<string, IUnitRow>;
    entered: Map<string, IUnitStep>;
    finished: Map<string, NonNullable<IUnitStep["finished"]>>;
  }
  const attempts = new Map<string, Attempt[]>();
  const collections = new Set<Collection>();
  for (const row of report.rows)
    if (row.stop?.phase === "body" && row.state === "not finished" && row.id)
      attempts.set(row.file, []);
  if (attempts.size) {
    for (const collection of report.collected) {
      const list = attempts.get(collection.file);
      if (!list) continue;
      const { reporter } = collection;
      if (!reporter || reporter.attempt !== list.length + 1 ||
          !Number.isSafeInteger(reporter.worker) || reporter.worker <= 0) {
        attempts.delete(collection.file);
        continue;
      }
      list.push({ worker: reporter.worker, collection, stopped: new Map(), entered: new Map(), finished: new Map() });
    }
    for (const row of report.rows) {
      if (!row.stop) continue;
      const attempt = attempts.get(row.file)?.[row.stop.attempt - 1];
      if (attempt && attempt.worker === row.stop.worker && row.stop.phase === "body" &&
          row.state === "not finished" && !attempt.stop) attempt.stop = row;
      else attempts.delete(row.file);
    }
    for (const step of report.steps ?? []) {
      const list = attempts.get(step.file);
      if (!list) continue;
      const attempt = list[(step.attempt ?? 0) - 1];
      if (!attempt || step.worker !== attempt.worker) {
        attempts.delete(step.file);
        continue;
      }
      if (step.id && (step.phase === "body" || step.phase === "restored" || step.phase === "stopped")) {
        if (attempt.entered.has(step.id)) attempts.delete(step.file);
        attempt.entered.set(step.id, step);
      }
      if (step.finished) {
        if (attempt.finished.has(step.finished.id)) attempts.delete(step.file);
        attempt.finished.set(step.finished.id, step.finished);
      }
    }
    for (const [file, list] of attempts) {
      const original = list[0]?.collection.cases;
      if (!original) continue;
      for (let i = 1; i < list.length; ++i) {
        const previous = list[i - 1]!;
        const current = list[i]!;
        const tests = current.collection.cases;
        const stop = previous.stop;
        const body = stop?.id && previous.entered.get(stop.id);
        const blocked = stop?.id && current.entered.get(stop.id);
        if (!stop?.id || !body || body.phase !== "body" || body.name !== stop.test || body.enteredAt === undefined ||
            previous.finished.has(stop.id) ||
            body.enteredAt !== stop.stop?.enteredAt || !blocked || blocked.phase !== "stopped" ||
            blocked.name !== body.name || previous.worker === current.worker ||
            tests.length !== original.length || tests.some(({ id, test }, j) =>
              original[j]!.id !== id || original[j]!.test !== test)) {
          attempts.delete(file);
          break;
        }
        // A completed callback can be restored by several successive workers
        // even if an intermediate reporter never delivered its row.
        for (const [id, step] of current.entered) {
          if (step.phase === "stopped") {
            const source = id === stop.id ? stop : previous.stopped.get(id);
            if (source?.test === step.name && !current.finished.has(id)) current.stopped.set(id, source);
            else attempts.delete(file);
            continue;
          }
          if (step.phase !== "restored") continue;
          const prior = previous.entered.get(id);
          const terminal = previous.finished.get(id);
          if (!current.finished.has(id) && (prior?.phase === "body" || prior?.phase === "restored") &&
              terminal?.name === step.name && prior.name === step.name)
            current.finished.set(id, terminal);
          else attempts.delete(file);
        }
      }
      if (attempts.has(file))
        for (const attempt of list.slice(1)) collections.add(attempt.collection);
    }
  }
  function repeated(prior: IUnitRow, row: IUnitRow): boolean {
    const list = attempts.get(row.file);
    const origin = prior.stop ?? prior.reporter;
    const target = row.reporter;
    if (!list || !origin || !target || !row.id || prior.test !== row.test ||
        prior.state !== row.state || origin.attempt >= target.attempt) return false;
    const before = list[origin.attempt - 1];
    const after = list[target.attempt - 1];
    if (!before || !after || before.worker !== origin.worker || after.worker !== target.worker) return false;
    const step = after.entered.get(row.id);
    if (!step || step.name !== row.test || row.stop) return false;
    if (step.phase === "stopped") {
      const stopped = prior.stop ? before.stop : before.stopped.get(row.id);
      return stopped !== undefined && stopped === after.stopped.get(row.id) && row.state === "not finished";
    }
    if (step.phase !== "restored" || prior.ms !== row.ms || prior.reason !== row.reason ||
        row.state === "skipped" || row.state === "not run") return false;
    const terminal = before.finished.get(row.id);
    return terminal !== undefined && terminal === after.finished.get(row.id) &&
      terminal.name === row.test && terminal.state === (row.state === "passed" ? "pass" : "fail");
  }
  return { collections, repeated };
}
