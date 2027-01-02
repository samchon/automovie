import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieStagingReport, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, onTestFinished, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { measured } from "../../../internal/statement/measured";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { playActs } from "../../../internal/test/staging/playActs";
import { misnamed } from "../../../internal/test/staging/misnamed";
import { stageMoments } from "../../../internal/test/staging/stageMoments";
import { stageWork } from "../../../internal/test/staging/stageWork";
import { statesOutcome } from "../../../internal/test/staging/statesOutcome";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { inspectStages } from "./inspectStages";
import { listStagedCases } from "./listStagedCases";

/** Share the requested families between the name check and the case checks in this suite. */
function gallery(load: typeof listStagedCases.family) {
  const loaded = new Map<string, ReturnType<typeof load>>();
  return (family: string) => {
    const known = loaded.get(family);
    if (known) return known;
    const cases = load(family);
    loaded.set(family, cases);
    return cases;
  };
}

test.each([8, 16])("Skip discarded gallery poses and prove actual staged construction counts for %i families", async (count) => {
  const names = Array.from({ length: count }, (_, i) => `family${i}`);
  const calls: string[] = [];
  const select = gallery(async (name) => {
    calls.push(name);
    return [];
  });
  assert.deepEqual(calls, []);
  const first = await select(names[0]!);
  assert.deepEqual(calls, [names[0]]);
  await select(names[count - 1]!);
  assert.equal(await select(names[0]!), first);
  assert.deepEqual(calls, [names[0], names[count - 1]]);
});

test.each([8, 16])("one phone contact per key for %i alternating or repeated taps", async (count) => {
  const { thumbVoices } = await import("./fingerCases");
  for (const alternating of [true, false, true]) {
    let reads = 0;
    const keys = Array.from({ length: count }, (_, i) => {
      const key = [alternating && i % 2 === 0 ? "left" : "right", i, -i] as const;
      Object.defineProperty(key, 1, { get() { ++reads; return i; } });
      return key;
    });
    const { voices } = thumbVoices(keys);
    assert.equal(reads, count);
    assert.deepEqual(voices.map(({ id }) => id), alternating ? ["left thumb", "right thumb"] : ["right thumb"]);
    for (const { id, sites } of voices) {
      const start = alternating && id === "right thumb" ? 1 : 0;
      const stride = alternating ? 2 : 1;
      assert.equal(sites.length, count / stride);
      for (const [order, { on, when, lasts }] of sites.entries()) {
        const i = start + stride * order;
        assert.ok(on.type === "offset");
        assert.deepEqual(on.shift, { x: i, z: -i });
        assert.equal(when, order === 0 ? 0.28 + start * 0.3 : stride * 0.3 - 0.09);
        assert.equal(lasts, 0.09);
      }
    }
  }
});

test.each([8, 16])("directional flight stores no unused yaw in %i spans", async (spans) => {
  const { circled } = await import("./airCases");
  const marks = circled({ radius: 300, degrees: 60, seconds: 6, spans });
  assert.equal(marks.length, spans + 1);
  assert.equal(marks.filter((mark) => Object.hasOwn(mark, "yaw")).length, 0);
  assert.equal(marks.at(-1)!.at, 6);
});

/** Require an actual answer at every unconditional outcome, including each pass. */
function requireOutcomes(statements: readonly IAutoMovieStagingStatement[], report: IAutoMovieStagingReport): void {
  const key = (path: readonly string[], passes: readonly number[]) => JSON.stringify([path, passes]);
  const answered = new Set<string>();
  for (const { statement, answers, unread } of report.statements) {
    assert.deepEqual(unread, [], statement.path.join("/"));
    if (answers.length) answered.add(key(statement.path, statement.passes));
  }
  for (const { meeting } of report.pairs)
    if (meeting) answered.add(key(meeting.path, meeting.passes));
  const visit = (rows: readonly IAutoMovieStagingStatement[], prefix: string[], passes: number[]): void => {
    for (const row of rows) {
      const path = [...prefix, row.id];
      if (row.type === "group") {
        if (row.until === undefined) visit(row.statements, path, passes);
      } else if (row.type === "cycle" && row.until.type === "passes") {
        for (let pass = 0; pass < row.until.count; ++pass)
          for (const member of row.members) visit(member.statements, path, [...passes, pass]);
      } else if (row.type === "goal" || row.type === "path" || row.type === "meeting" ||
        (row.type === "condition" && row.required) ||
        (row.type === "relation" && !row.except?.length && (row.begin !== undefined || row.during.to !== null))) {
        assert.ok(answered.has(key(path, passes)), "missing answer " + key(path, passes));
      }
    }
  };
  visit(statements, [], []);
  assert.ok(answered.size > 0, "empty report");
}

test("an unrelated answer cannot conceal a missing or empty requirement", () => {
  const statements = ["first", "second"].map((id) => ({
    ...measured(id, during(STAGE_START, null), {
      type: "distance", from: onPart("ground", "top"), to: onPart("box", "bottom"),
    }, { most: 0.01 }, 0.001), required: true,
  }));
  const { report } = playActs({ seconds: 1, gravity: 0, statements, bodies: [GROUND, placeBox({
    id: "box", mass: null, at: { x: 0, y: 0.05, z: 0 }, half: { x: 0.05, y: 0.05, z: 0.05 },
  })] });
  requireOutcomes(statements, report);
  for (const empty of [false, true])
    assert.throws(() => requireOutcomes(statements, { ...report, statements: report.statements.flatMap((row) =>
      row.statement.path[0] !== "second" ? [row] : empty ? [{ ...row, answers: [] }] : []) }), /missing answer.*second/);
});

describe("Uses of the acts", (): void => {
  const families: readonly string[] = listStagedCases.families();
  const cases = gallery(listStagedCases.family);
  // A synchronous compile may never yield to a timer. For an isolated case,
  // forward the suite session's query boundaries to the case's own observer.
  // The profiled runner already installs its observer before suite collection.
  const trace = process.env.MOTION_CASE_PHASES === "1" && !stageWork.current();
  const { compiler } = useStageCompiler(trace ? {
    observe: (event, close) => stageWork.current()?.observe(event, close),
  } : {});
  const inspected: AutoMovieCompiler = inspectStages(compiler);

  test("Qualify relative surface positions against a rescaled wipe", async () => {
    const wipes = await cases("wipe");
    const ends: number[][] = [];
    for (const [size, width] of [["narrow", 0.2], ["wide", 0.4], ["narrow", 0.2]] as const) {
      const input = wipes.find(({ name }) => name === "surface-wipe-" + size)!.stage(UNLIKE_PEOPLE[0]);
      const rig = input.bodies.find(({ id }) => id === "table")!.rig;
      assert.ok(rig.type === "rig");
      const patch = rig.sites!.find(({ id }) => id === "top")!.surface;
      assert.ok(patch.type === "patch");
      const xs = patch.outline.map(({ x }) => x);
      const edges = [Math.min(...xs), Math.max(...xs)];
      assert.equal(edges[1]! - edges[0]!, width);
      const played = playActs(input);
      const top = played.frame("table", "top", 0).position;
      const actual = [1, 2].map((second, i) => {
        const tip = played.frame("arm", "tip", second).position;
        assertNear(tip.x - top.x, edges[i]!, "edge", 0.001);
        assertNear(tip.y, top.y, "height", 0.001);
        assertNear(tip.z, top.z, "depth", 0.001);
        return tip.x - top.x;
      });
      ends.push(actual);
    }
    assert.deepEqual(ends[2], ends[0]);
    for (const side of [0, 1]) assert.ok(Math.abs(ends[1]![side]! - ends[0]![side]!) > 0.001);
  });

  test("Preserve material surface edits across motion continuations", () => {
    const ids = ["snow", "dent", "foam", "soil"];
    const stamp = placeBox({ id: "stamp", mass: null, at: { x: -1, y: 0.06, z: 0 },
      half: { x: 0.1, y: 0.05, z: 0.1 } });
    const tool = placeBox({ id: "tool", mass: 1, at: { x: -0.5, y: 0.06, z: 0 },
      half: { x: 0.05, y: 0.05, z: 0.05 }, velocity: { x: 1, y: 0, z: 0 } });
    const bed = (depth: number): IAutoMovieStagingBody => ({
      ...GROUND, layers: ids.map((id, i) => ({
        id, on: "box", repose: 35, by: [{ body: id === "dent" ? "stamp" : "tool" }],
        ...(id === "soil" ? { lays: [{
          during: during(STAGE_START, at("start", 0.4)), at: onPart("tool", "bottom"), radius: 0.12, volume: 0.001,
        }] } : {}),
        material: { id, name: null, metallic: 0, roughness: 1, opacity: 1, baseColorTexture: null,
          emissive: null, baseColor: { r: 1, g: 1, b: 1, a: null, hex: null } },
        patches: [{ depth: i === 2 ? depth : 0.04 }],
      })),
    });
    const stage = (bodies: readonly IAutoMovieStagingBody[]): IAutoMovieStaging => ({
      type: "staging", id: "surface", gravity: { x: 0, y: 0, z: 0 }, clearance: null, bodies,
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 }, end: at("close"), statements: stageMoments(1),
    });
    const run = (depth: number, session = compiler().staging) => {
      const first = session.motion({ staging: stage([bed(depth), tool, stamp]) });
      assert.ok(first.success);
      const { start: _bed, ...floor } = bed(0.03);
      const { start: _tool, ...traveller } = tool;
      const { start: _stamp, ...dent } = stamp;
      const next = session.motion({
        staging: stage([traveller, floor, dent]), continues: { motion: first.value, second: 0.5 },
      });
      assert.ok(next.success);
      const { history, layers } = next.value;
      assert.ok(history);
      assert.equal(history.second, 0.5);
      assert.deepEqual(history.bodies, [1, 0, 2]);
      const soil = history.motion.layers?.find(({ id }) => id === "soil");
      assert.deepEqual(soil?.lays.map(({ from, interval, volume }) => [from, interval, volume]),
        [[{ body: 1, link: 0 }, { start: 0, end: 0.4 }, 0.001]]);
      assert.deepEqual(history.motion.layers?.map(({ id, body, by, patches }) =>
        [id, body, by, patches[0]!.depth]), ids.map((id, i) => [id, 0, [{ body: i === 1 ? 2 : 1, link: 0 }], i === 2 ? depth : 0.04]));
      assert.deepEqual(layers?.map(({ id, body, by }) => [id, body, by]),
        ids.map((id) => [id, 1, [{ body: id === "dent" ? 2 : 0, link: 0 }]]));
      return history;
    };
    const original = run(0.03);
    const independent = withStageCompiler.fresh(() => run(0.03, withStageCompiler.current()!.staging));
    assert.notEqual(independent.motion, original.motion);
    assert.deepEqual(independent, original);
    assert.deepEqual(run(0.03), original);
    assert.notDeepEqual(run(0.02), original);
    assert.deepEqual(run(0.03), original);
  });

  test("Keep both impact sides observable after adding an unrelated leader", () => {
    const edge = at("start", 0.5);
    const rate = { type: "rate", of: { type: "distance", from: onPart("ground", "top"), to: onPart("box") } } as const;
    const box = (id: string, x: number, mass: number | null) => placeBox({
      id, mass, at: { x, y: 0.05, z: 0 }, half: { x: 0.05, y: 0.05, z: 0.05 },
    });
    const run = (led: boolean) => {
      const played = playActs({
        seconds: 1, gravity: 0, bodies: [GROUND, box("box", 0, 1), box("lead", 6, null), box("other", 6.25, 1)],
        statements: [
          { type: "relation", id: "rest", a: onPart("ground", "top"), b: facing(onPart("box", "bottom")),
            meet: "frames", during: during(STAGE_START, edge), end: { over: 0, speed: 40, speedTolerance: 0.001 } },
          ...(led ? [{ type: "relation", id: "other hold", a: shifted(onPart("lead"), { x: 0.25 }), b: onPart("other"),
            meet: "frames", during: during(STAGE_START, null), lead: 1 } as const] : []),
          { ...measured("arrival", during(STAGE_START, edge), rate, { most: 0.001 }, 0.001), required: true },
          { ...measured("departure", during(edge, null), rate, { least: 39.999 }, 0.001), required: true },
          { type: "choice", id: "before", at: edge, groups: [
            { id: "still", when: { type: "within", measure: rate, within: { most: 0.001 }, tolerance: 0.001 },
              statements: [{ type: "instant", id: "chosen", at: { type: "second", second: 0.75 } }] },
          ] },
        ],
      });
      const index = played.motion.relations.findIndex(({ statement }) => statement.path[0] === "rest");
      assert.ok(index >= 0);
      const rates = (["left", "right"] as const).map((side) => {
        const sample = played.reader.read({ second: 0.5, side, rates: true });
        assert.equal(sample.relations.includes(index), side === "left");
        const state = sample.bodies[1]!;
        assert.ok(state.type === "present" && state.velocities);
        return state.velocities[1]!;
      });
      assertNear(rates[0]!, 0, "arrival", 0.001);
      assertNear(rates[1]!, 40, "departure", 0.001);
      assert.equal(played.second("before/still/chosen"), 0.75);
      for (const id of ["arrival", "departure"]) {
        const goal = played.report.statements.find(({ statement }) => statement.path[0] === id);
        assert.ok(goal?.answers.length && goal.answers.every(({ outcome }) => outcome.type === "met"), id);
      }
      const events = played.motion.events.filter(({ statement }) => statement.path[0] === "rest");
      assert.ok(events.some(({ kind, second }) => kind === "end" && second === 0.5));
      return { rates, events };
    };
    assert.deepEqual(run(true), run(false));
  });

  test.each([
    ["aerial-jump-up", "m-long-armed", "aerial"],
    ["seated-mount-stool", "f-small", "seated"],
    ["locomotion-travel-run", "m-large", "locomotion"],
    ["climb-ladder-up", "f-small", "climb"],
  ] as const)("%s by %s reaches what it states", async (name, person, family) => {
    if (trace && !stageWork.current()) {
      const local = stageWork(({ phase, active, request, detail }) => {
        // Keep serialized queries and full reports out of the diagnostic stream.
        const boundary = phase === "returned" ? detail : phase.startsWith("stagingCompilation.") &&
          typeof detail === "object" && detail !== null && "type" in detail && "n" in detail
          ? { type: detail.type, n: detail.n } : undefined;
        process.stderr.write(JSON.stringify({ name, person, request, phase, active, boundary }) + "\n");
      }, () => 0);
      stageWork.bind(local);
      onTestFinished(() => stageWork.bind());
    }
    const work = stageWork.current();
    work?.mark("gallery family", { family, name, person });
    const rows = await cases(family);
    work?.mark("gallery loaded", { rows: rows.length });
    const matches = rows.filter((row) => row.name === name);
    assert.equal(matches.length, 1, name);
    work?.mark("gallery stage");
    const stage = matches[0]!.stage(person);
    work?.mark("gallery declaration", { statements: stage.statements.length, bodies: stage.bodies.length });
    assert.ok(statesOutcome(stage.statements), name);
    const { report } = playActs(stage);
    work?.mark("gallery report", { statements: report.statements.length, pairs: report.pairs.length });
    requireOutcomes(stage.statements, report);
    assert.deepEqual(report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), []);
    assert.deepEqual(report.limits.filter(({ answer }) => answer.outcome.type !== "met"), []);
    assert.deepEqual(report.pairs.filter(({ answer }) => answer.outcome.type !== "met"), []);
    work?.mark("gallery checked");
  });

  test("each has a name of its own", async () => {
    const names = new Set<string>();
    const repeated: string[] = [];
    for (const family of await Promise.all(families.map(cases)))
      for (const { name } of family)
        if (names.has(name)) repeated.push(name);
        else names.add(name);
    assert.deepEqual(repeated, []);
  });

  test.each(families)("every case of the family %s states a contact, a goal, a way or a condition, and names what is in reach", async (family) => {
    const rows = await cases(family);
    const read = withStageCompiler(inspected, () => rows.map(({ name, stage }) => {
      const { statements, seconds } = stage(UNLIKE_PEOPLE[0]);
      return { name, finished: statesOutcome(statements), faults: [...new Set(misnamed([...stageMoments(seconds), ...statements]))] };
    }));
    assert.deepEqual(read.filter(({ finished }) => !finished).map(({ name }) => name), []);
    assert.deepEqual(read.filter(({ faults }) => faults.length > 0).map(({ name, faults }) => [name, faults]), []);
  });
});
