import type {
  IAutoMovieRig,
  IAutoMovieStagedSampleBody,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../AutoMovieCompiler";
import { readJoin } from "../internal/motion-archive/readJoin";
import { createDatabase } from "../internal/records/createDatabase";
import { createBarrierStaging } from "../internal/test/createBarrierStaging";
import { createStorage } from "../internal/test/createStorage";
import { read } from "../internal/test/read";
import { TRIAL_SETTING } from "../internal/test/trial/TRIAL_SETTING";
import { answersOf } from "../internal/test/trial/answersOf";
import { createHorseWalk } from "../internal/test/trial/createHorseWalk";
import { createPersonGlass } from "../internal/test/trial/createPersonGlass";
import { createPersonWalk } from "../internal/test/trial/createPersonWalk";
import { createReachRig } from "../internal/test/trial/createReachRig";
import { createTrialReader } from "../internal/test/trial/createTrialReader";
import { trialPieces } from "../internal/test/trial/trialPieces";
import { goalOnPlace } from "../internal/test/trial/goalOnPlace";
import { placeBody } from "../internal/test/trial/placeBody";
import { watchStaging } from "../internal/test/watchStaging";
import { AutoMovieCompilerRecording } from "./AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "./AutoMovieCompilerStagingCompilation";

const still = { x: 0, y: 0, z: 0, w: 1 };
const block = (id: string, size: number): IAutoMovieRig => ({
  type: "rig", id, materials: [{ id: "wood", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [{
    id: "block",
    mass: { mass: 2, centre: { x: 0, y: size, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
    solids: [{ kind: "box", id: "box", material: "wood", halfExtents: { x: size, y: size, z: size }, transform: { position: { x: 0, y: size, z: 0 }, rotation: still } }],
  }],
  sites: [
    { id: "under", on: { type: "link", id: "block", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } }, surface: { type: "point" }, material: "wood" },
    { id: "over", on: { type: "link", id: "block", frame: { position: { x: 0, y: 2 * size, z: 0 }, rotation: still } }, surface: { type: "point" }, material: "wood" },
  ],
});
const at = (id: string): { readonly type: "instant"; readonly id: string } => ({ type: "instant", id });
const carries: IAutoMovieStaging = {
  type: "staging", id: "carries", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
  gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: at("stop"),
  bodies: [
    { id: "below", rig: block("below", 0.5), fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
    { id: "above", rig: block("above", 0.1), start: { in: { type: "body", body: "below", frame: "over" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
  ],
  statements: [
    { type: "instant", id: "start", at: { type: "second", second: 0 } },
    { type: "instant", id: "stop", at: { type: "second", second: 2 } },
    {
      type: "path", id: "moves", during: { type: "interval", from: at("start"), to: at("stop") }, pace: { type: "eased" },
      course: { type: "points", frame: { type: "body", body: "below" }, in: { type: "world" }, points: [{ place: { x: 1, y: 0, z: 0 } }], attitude: { type: "free" } },
    },
    {
      type: "relation", id: "stands", during: { type: "interval", from: at("start"), to: null }, meet: "frames", lead: 1,
      a: { type: "body", body: "below", frame: "over" }, b: { type: "body", body: "above", frame: "under" }, hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
    },
  ],
};

describe("Compilation of a staging", (): void => {
  const compile = (staging: IAutoMovieStaging, times = 1): readonly IAutoMovieStagingCompilation[] => {
    const db = createDatabase();
    const run = AutoMovieCompilerStagingCompilation.install({
      records: AutoMovieCompilerRecording.create({ registry: db }),
      rig: () => { throw new Error("Every body states its rig in place."); },
    });
    const results = Array.from({ length: times }, () => read(db, (context) => run(context, { staging })));
    db.close();
    return results.map((result) => {
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      return result.value;
    });
  };

  test("a body that is carried moves with what carries it", (): void => {
    const [compiled] = compile(carries);
    assert.equal(compiled?.motion.bodies[1]?.placements[0]?.type, "held");
    const answers = compiled?.report.statements.flatMap((statement) => statement.answers) ?? [];
    assert.ok(answers.length > 0 && answers.every((answer) => answer.outcome.type === "met"));
    assert.ok(compiled?.report.statements.every((statement) => statement.unread.length === 0));
  });

  test("what bears a body pushes with its weight, and nothing does where the relation does not hold", (): void => {
    const db = createDatabase();
    const { loads } = AutoMovieCompilerStagingCompilation.open({
      records: AutoMovieCompilerRecording.create({ registry: db }),
      rig: () => { throw new Error("Every body states its rig in place."); },
    });
    const at = (second: number) => {
      const answer = read(db, (context) => loads(context, { staging: carries, second, side: "right" }));
      assert.ok(answer.success);
      return answer.value;
    };
    // The two kilograms are carried on the level, one metre above the ground.
    const [load, ...others] = at(1);
    assert.deepEqual(others, []);
    assert.ok(load?.type === "loaded");
    assert.ok(Math.abs(load.force.y - 2 * 9.81) < 0.02);
    assert.ok(Math.abs(load.point.y - 1) < 0.001);
    assert.deepEqual(at(5), [null]);
    db.close();
  });

  test("the same staging gives the same motion, in one session and in two", (): void => {
    const [first, second] = compile(carries, 2);
    const [other] = compile({ ...carries, statements: [...carries.statements].sort((one, two) => Number(one.type === "instant") - Number(two.type === "instant")) });
    assert.equal(first?.motion.digest, second?.motion.digest);
    assert.equal(first?.motion.digest, other?.motion.digest);
  });

  test("two equal bodies with equal statements move alike", (): void => {
    const names = ["left", "right"] as const;
    const reaches: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "alike", end: at("stop"),
      bodies: names.map((name) => placeBody(name, createReachRig(name, ["y", "x", "x"], 0.3, 20), {}, true)),
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "reached", at: { type: "second", second: 1 } },
        { type: "instant", id: "stop", at: { type: "second", second: 2 } },
        ...names.map((name) => goalOnPlace(name, at("reached"), { type: "body", body: name, frame: "tip" }, { x: 0.3, y: 0.2, z: 0.6 })),
      ],
    };
    const [compiled] = compile(reaches);
    const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: compiled!.motion });
    assert.ok(player.success);
    for (let step: number = 0; step <= 48; ++step) {
      const [left, right]: readonly IAutoMovieStagedSampleBody[] = player.value.read({ second: step / 24, side: "right", rates: true }).bodies;
      assert.ok(left?.type === "present" && right?.type === "present");
      assert.deepEqual([left.values, left.rates], [right.values, right.rates]);
      if (step === 24) assert.ok(left.values.some((value) => Math.abs(value - 20) > 1));
    }
  });

  test("a report before archival and a restored archive give one located answer across sessions", async (): Promise<void> => {
    const stage = (line: number): IAutoMovieStaging => {
      const base = createBarrierStaging({ angle: 50, end: 4 });
      return {
        ...base, report: ["corrections"],
        statements: base.statements.map((one, index) => ({
          ...one, location: { file: "crossing.ts", line: line + index, column: 1 },
        })),
      };
    };
    const storage = createStorage();
    const control = createStorage();
    const identity = () => ({
      productionDigest: "crossing", compilerDigest: "archive", runtime: "node", platform: "win32", architecture: "x64",
    });
    const reads: string[] = [];
    const compiler = new AutoMovieCompiler({
      identity,
      observe(event) {
        if (event.name === "stagingCompilation.report" && (event.type === "execute" || event.type === "reuse"))
          reads.push(event.type);
      },
    });
    const fresh = new AutoMovieCompiler({ identity });
    const reload = new AutoMovieCompiler({ identity });
    try {
      const request = { staging: stage(1).id };
      assert.ok(compiler.replace([stage(1)]).success);
      assert.ok(fresh.replace([stage(1)]).success);
      const report = compiler.staging.report({ ...request, demand: { report: false } });
      const kept = await compiler.staging.keep(request, storage);
      const cold = await fresh.staging.keep(structuredClone(request), control);
      assert.ok(report.success && kept.success && cold.success);
      assert.deepEqual(kept.value.compilation, cold.value.compilation);
      assert.deepEqual(report.value, cold.value.compilation.report);
      assert.deepEqual(report.warnings, cold.warnings);
      assert.deepEqual([...storage.objects.values()].map(({ bytes }) => bytes),
        [...control.objects.values()].map(({ bytes }) => bytes));
      assert.ok(storage.objects.size > 0);
      assert.ok(compiler.update(stage(20)).success);
      assert.ok(reload.replace([stage(20)]).success);
      const moved = compiler.staging.report(request);
      const restored = await reload.staging.keep(request, storage);
      const compiled = compiler.staging.compile(request);
      assert.ok(moved.success && restored.success && compiled.success);
      assert.equal(restored.value.type, "restored");
      assert.deepEqual(restored.value.compilation, compiled.value);
      assert.deepEqual(moved.value, compiled.value.report);
      assert.deepEqual(restored.warnings, moved.warnings);
      assert.equal(report.value.statements[0]!.location?.line, 1);
      assert.equal(moved.value.statements[0]!.location?.line, 20);
      assert.equal(kept.value.compilation.motion.digest, compiled.value.motion.digest);
      assert.deepEqual(reads, ["execute"]);
    } finally {
      compiler.close();
      fresh.close();
      reload.close();
    }
  });

  test("a restored handoff keeps both holders and the left continuation after shuffled playback", async () => {
    const path = carries.statements.find((one) => one.type === "path");
    const grip = carries.statements.find((one) => one.type === "relation");
    assert.ok(path?.course.type === "points" && grip);
    // Two moving attachment frames coincide. Only the active relation tells
    // which one holds the block, even when the positions and velocities agree.
    const holder = (id: string) => {
      const rig = block(id, 0.5);
      return {
        ...carries.bodies[0]!, id,
        rig: { ...rig, links: rig.links.map((link) => ({ ...link, solids: [] })) },
      };
    };
    const stage: IAutoMovieStaging = {
      ...carries, id: "handoff",
      bodies: [holder("below"), carries.bodies[1]!, holder("receiver")],
      statements: [
        ...carries.statements.filter((one) => one.type === "instant"),
        { type: "instant", id: "switch", at: { type: "second", second: 1 } },
        path,
        { ...path, id: "receives", course: { ...path.course, frame: { type: "body", body: "receiver" } } },
        { ...grip, during: { type: "interval", from: at("start"), to: at("switch") } },
        {
          ...grip, id: "taken", a: { type: "body", body: "receiver", frame: "over" },
          during: { type: "interval", from: at("switch"), to: null },
        },
      ],
    };
    const next: IAutoMovieStaging = {
      ...stage, id: "released",
      bodies: stage.bodies.map(({ start: _start, ...body }) => body),
      statements: [{ type: "instant", id: "stop", at: { type: "second", second: 1 } }],
    };
    const calls: string[] = [];
    const open = () => new AutoMovieCompiler({
      identity: () => ({
        productionDigest: "handoff", compilerDigest: "archive", runtime: "node", platform: "win32", architecture: "x64",
      }),
      observe({ type, name }) {
        if (type === "execute" || type === "service") calls.push(name);
      },
    });
    using writer = open();
    using reader = open();
    using cold = open();
    for (const session of [writer, reader, cold])
      assert.ok(session.replace(structuredClone([stage, next])).success);
    const request = { staging: stage.id };
    const storage = createStorage();
    const kept = await writer.staging.keep(request, storage);
    assert.ok(kept.success && kept.value.type === "rebuilt");
    const restored = await reader.staging.keep(request, storage);
    assert.ok(restored.success && restored.value.type === "restored");
    const fresh = cold.staging.compile(request);
    assert.ok(fresh.success);
    const { motion, report } = restored.value.compilation;
    assert.deepEqual(report, fresh.value.report);
    assert.deepEqual(restored.warnings, fresh.warnings);
    assert.deepEqual(motion.events, fresh.value.motion.events);
    const events = motion.events.filter((event) => event.second === 1 && event.relation >= 0);
    assert.ok(events.some(({ kind }) => kind === "end") && events.some(({ kind }) => kind === "begin"));
    const prepare = (motion: IAutoMovieStagingCompilation["motion"]) => {
      const result = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      assert.ok(result.success);
      return result.value;
    };
    const actual = prepare(motion);
    const reference = prepare(fresh.value.motion);
    const moments = [
      { second: 0.75, side: "right", rates: true },
      { second: 1, side: "left", rates: true },
      { second: 1, side: "right", rates: true },
      { second: 1.25, side: "left", rates: true },
    ] as const;
    const expected = moments.map((moment) => reference.read(moment));
    const positions = expected.map((sample, i) => {
      const block = sample.bodies[1]!;
      assert.ok(block.type === "present" && block.velocities && block.velocities[0]! > 0);
      const { second, side } = moments[i]!;
      const state = AutoMovieKinematicsMotionPlaying.state({ motion, second, side });
      assert.ok(state.success);
      assert.deepEqual(state, AutoMovieKinematicsMotionPlaying.state({ motion: fresh.value.motion, second, side }));
      assert.equal(state.value.relations.length, 1);
      assert.equal(state.value.bodies[1]!.held?.body, i < 2 ? 0 : 2);
      assert.equal(state.value.bodies[1]!.held?.relation, 0);
      assert.deepEqual(state.value.bodies[1]!.sample, block);
      if (second === 1 && side === "left") assert.deepEqual(readJoin({ motion, second }).state, state.value);
      return block.frames[0]!;
    });
    assert.ok(positions[0]! < positions[1]! && positions[2]! < positions[3]!);
    assert.notDeepEqual(expected[1]!.relations, expected[2]!.relations);
    const replay = (order: number[]) => {
      calls.length = 0;
      for (const player of [actual, reference]) {
        for (const i of order) assert.deepEqual(player.read(moments[i]!), expected[i]);
        assert.deepEqual(player.batch(order.map((i) => moments[i]!)), order.map((i) => expected[i]));
      }
      assert.deepEqual(calls, []);
    };
    replay([3, 2, 1, 0]);
    const advance = (session: AutoMovieCompiler, previous: typeof motion) => {
      const result = session.staging.compile({ staging: next.id, continues: { motion: previous, second: 1 } });
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      assert.equal(result.value.motion.history?.motion, previous);
      assert.equal(result.value.motion.history?.second, 1);
      return result;
    };
    const continued = advance(reader, motion);
    assert.deepEqual(continued, advance(cold, fresh.value.motion));
    const after = prepare(continued.value.motion);
    const released = after.read({ second: 0.25, rates: true }).bodies[1]!;
    const before = expected[1]!.bodies[1]!;
    // Without statements driving it in the continuation, the body holds its incoming placement
    // rather than falling under implicit gravity.
    assert.ok(
      before.type === "present" &&
      released.type === "present" &&
      Math.abs(released.frames[1]! - before.frames[1]!) <= stage.tolerance.distance,
    );
    replay([1, 3, 0, 2, 2, 1]);
  });

  test.each([false, true])("an earlier selective motion cannot hide the restored full report (undo %s)", async (undo): Promise<void> => {
    const storage = createStorage();
    const identity = () => ({
      productionDigest: "barrier", compilerDigest: "reports", runtime: "node", platform: "win32", architecture: "x64",
    });
    const staging = createBarrierStaging({ angle: 45, end: 4 });
    const request = { staging: staging.id };
    using writer = new AutoMovieCompiler({ identity });
    assert.ok(writer.replace([staging]).success);
    const kept = await writer.staging.keep(request, storage);
    assert.ok(kept.success);
    const events: string[] = [];
    using reader = new AutoMovieCompiler({
      identity,
      observe({ type, name }) {
        if (type === "execute" || type === "reuse") events.push(type + " " + name);
      },
    });
    assert.ok(reader.replace([staging]).success);
    assert.ok(reader.staging.motion({ ...request, demand: { outputs: [] } }).success);
    const restored = await reader.staging.keep(request, storage);
    assert.ok(restored.success && restored.value.type === "restored");
    if (undo) {
      assert.ok(reader.staging.motion(request).success);
      assert.ok(reader.staging.compile({ ...request, demand: { report: false } }).success);
    }
    events.length = 0;
    const report = reader.staging.report(request);
    assert.ok(report.success);
    assert.deepEqual(report.value, kept.value.compilation.report);
    assert.deepEqual(report.warnings, kept.warnings);
    assert.deepEqual(events.filter((event) => event.startsWith("execute ")), [
      "execute stagingCompilation.reportResult",
    ]);
    assert.ok(events.includes("reuse stagingCompilation.compilation"));
  });

  test("a motion followed by its report ignores other entries and untested compilations", (): void => {
    const staging = createBarrierStaging({ angle: 45, end: 4 });
    const request = { staging: staging.id };
    const extra: number[] = [];
    for (const prior of ["other entry", "untested", "previous motion"]) {
      let wrappers = 0;
      using compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute" && name === "stagingCompilation.compilation") ++wrappers;
        },
      });
      using other = compiler.open("other");
      assert.ok(compiler.replace([staging]).success && other.replace([staging]).success);
      const first = prior === "other entry"
        ? other.staging.compile(request)
        : compiler.staging.compile({ ...request, demand: { report: false } });
      assert.ok(first.success);
      const motion = compiler.staging.motion(request);
      assert.ok(motion.success);
      if (prior === "previous motion")
        assert.ok(compiler.staging.motion({ ...request, demand: { outputs: [] } }).success);
      wrappers = 0;
      const report = compiler.staging.report(request);
      assert.ok(report.success);
      extra.push(wrappers);
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.replace([staging]).success);
      assert.deepEqual(report, fresh.staging.report(request));
      assert.deepEqual(motion, fresh.staging.motion(request));
    }
    assert.deepEqual(extra, [0, 0, 0]);
  });

  test("compile and report prepare a single laid draft in either order", (): void => {
    const ball: IAutoMovieRig = {
      type: "rig",
      id: "ball",
      links: [{
        id: "ball",
        mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } },
        solids: [],
      }],
    };
    const mixed: IAutoMovieStaging = {
      type: "staging",
      id: "mixed-path",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: at("stop"),
      bodies: [
        {
          id: "mover",
          rig: ball,
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
        },
        {
          id: "hinged",
          rig: createBarrierStaging().bodies[1]!.rig,
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 4, y: 0, z: 0 }, rotation: still } },
        },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "mid", at: { type: "second", second: 1 } },
        { type: "instant", id: "stop", at: { type: "second", second: 2 } },
        {
          type: "path",
          id: "slide",
          during: { type: "interval", from: at("start"), to: at("stop") },
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: { type: "body", body: "mover" },
            in: { type: "world" },
            points: [{ place: { x: 1, y: 0, z: 0 } }],
            attitude: { type: "free" },
          },
        },
        {
          type: "base",
          id: "hold-flat",
          body: "hinged",
          during: { type: "interval", from: at("start"), to: at("stop") },
          pace: { type: "eased" },
          keys: [
            { at: at("start"), values: [{ of: "hinge", axis: "lift", value: 0 }] },
            { at: at("stop"), values: [{ of: "hinge", axis: "lift", value: 0 }] },
          ],
        },
        {
          type: "goal",
          id: "lift",
          when: { type: "moment", at: at("mid") },
          aim: {
            type: "measure",
            measure: { type: "coordinate", coordinate: { body: "hinged", of: "hinge", axis: "lift" } },
            within: { least: 45, most: 45 },
          },
        },
      ],
    };

    // A lookup at the inner report pass occurs only after the laid motion has been prepared.
    const requests = [false, true].map((reportFirst) => {
      const records: string[] = [];
      const session = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute" || type === "reuse")
            records.push(`${type} ${name}`);
        },
      });
      try {
        assert.ok(session.replace([{ ...mixed, report: ["corrections"] }]).success);
        const request = { staging: mixed.id };
        const report = () => session.staging.report(request);
        const compile = () => session.staging.compile(structuredClone(request));
        const [one, two] = reportFirst ? [report(), compile()] as const : [compile(), report()] as const;
        assert.ok(one.success && two.success);
        const compilation = "report" in one.value ? one.value : two.value;
        const findings = "report" in one.value ? two.value : one.value;
        assert.ok("report" in compilation);
        assert.deepEqual(compilation.report, findings);
        assert.deepEqual(one.warnings, two.warnings);
        assert.equal(records.filter((entry) => entry === "execute stagingCompilation.played").length, 1);
        assert.deepEqual(
          records.filter((entry) => entry.endsWith(" stagingCompilation.compilation")),
          ["execute stagingCompilation.compilation", "reuse stagingCompilation.compilation"],
        );
        assert.deepEqual(session.staging.report({ ...request, demand: { report: true } }).value, findings);
        // The located report is cached directly as `stagingCompilation.reportResult` and reused on repeat.
        assert.deepEqual(
          records.filter((entry) => entry.endsWith(" stagingCompilation.reportResult")),
          ["execute stagingCompilation.reportResult", "reuse stagingCompilation.reportResult"],
        );
        return records.filter((entry) => entry.endsWith(" stagingCompilation.report"));
      } finally {
        session.close();
      }
    });
    // Look at the draft given to the pass before record lookup. A reused report
    // alone cannot tell whether the movement was written a second time.
    const drafts = [true, false].map((reportFirst) => {
      const db = createDatabase();
      let prepared: number = 0;
      try {
        const records = AutoMovieCompilerRecording.create({ registry: db });
        const operations = AutoMovieCompilerStagingCompilation.open({
          records: {
            record(definition) {
              const run = records.record(definition);
              return (context, input) => {
                if (definition.name === "stagingCompilation.report") {
                  assert.ok(input !== null && typeof input === "object" && "props" in input);
                  const props = input.props;
                  assert.ok(props !== null && typeof props === "object" && "laid" in props && "motion" in props);
                  assert.ok(props.laid !== null && props.laid !== props.motion);
                  ++prepared;
                }
                return run(context, input);
              };
            },
          },
          rig: () => assert.fail("Both rigs are inline."),
        });
        const staging: IAutoMovieStaging = { ...mixed, report: ["corrections"] };
        const report = () => read(db, (context) => operations.report(context, { staging }));
        const compile = () => read(db, (context) => operations.compile(context, { staging: structuredClone(staging) }));
        const early = reportFirst ? report() : undefined;
        const compilation = compile();
        const result = early ?? report();
        assert.ok(compilation.success && result.success);
        assert.deepEqual(compilation.value.report, result.value);
        const explicit = read(db, (context) => operations.compile(context, { staging, demand: { report: true } }));
        assert.deepEqual(explicit, compilation);
        const forced = read(db, (context) => operations.report(context, { staging, demand: { report: false } }));
        assert.deepEqual(forced, result);
        return prepared;
      } finally {
        db.close();
      }
    });
    assert.deepEqual({ requests, drafts }, {
      requests: [["execute stagingCompilation.report"], ["execute stagingCompilation.report"]],
      drafts: [1, 1],
    });
  });

  test("a cold consumer asks once for playback and a repeated public request reuses its preparation", (): void => {
    const cases = [
      ["compile"], ["motion"], ["report"],
      ["compile", "report"], ["report", "compile"],
    ] as const;
    const results = cases.map((order) => {
      const history: string[] = [];
      const compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (name === "stagingCompilation.played" && (type === "execute" || type === "reuse"))
            history.push(type);
        },
      });
      try {
        const staging = createBarrierStaging({ angle: 45 });
        assert.ok(compiler.replace([staging]).success);
        const request = { staging: staging.id };
        const first = order.map((name) => compiler.staging[name](request));
        assert.ok(first.every((answer) => answer.success));
        const cold = history.splice(0);
        assert.ok(compiler.replace([structuredClone(staging)]).success);
        const next = order.map((name) => compiler.staging[name](structuredClone(request)));
        assert.deepEqual(next, first);
        return { order, cold, repeated: history.splice(0) };
      } finally {
        compiler.close();
      }
    });
    assert.ok(results.every(({ order, cold, repeated }) =>
      cold[0] === "execute" && cold.filter((type) => type === "execute").length === 1 &&
      cold.length <= order.length && repeated.length === 0), JSON.stringify(results));
  });

  test("report and compilation retain the same ordered errors through removal and repair", (): void => {
    const original = createBarrierStaging({ angle: 45, end: 4 });
    for (const reportFirst of [false, true]) {
      const executed: string[] = [];
      const compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute") executed.push(name);
        },
      });
      try {
        const request = { staging: original.id };
        const reports = (): number => executed.filter((name) => name === "stagingCompilation.reportResult").length;
        const missing = compiler.staging.report(request);
        assert.ok(!missing.success);
        assert.equal(missing.value, null);
        assert.equal(missing.errors[0]?.producer, "staging.report");
        assert.equal(reports(), 1);
        const before = executed.length;
        assert.deepEqual(compiler.staging.report(structuredClone(request)), missing);
        assert.equal(executed.length, before);
        const partial: IAutoMovieStaging = {
          ...original,
          bodies: [
            ...original.bodies,
            ...["west", "east"].map((id) => ({
              id,
              rig: { type: "reference" as const, target: "rig" as const, id },
              start: { in: { type: "world" as const }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
            })),
          ],
        };
        const declaredAt = reports();
        assert.ok(compiler.replace([partial]).success);
        const report = () => compiler.staging.report({ ...request, demand: { report: false } });
        const first = reportFirst ? report() : undefined;
        const compilation = compiler.staging.compile(request);
        const findings = first ?? report();
        assert.ok(!compilation.success && !findings.success);
        assert.ok(compilation.value !== null);
        assert.deepEqual(compilation.value.report, findings.value);
        assert.deepEqual(compilation.errors, findings.errors);
        assert.deepEqual(compilation.warnings, findings.warnings);
        // A missing declaration and the resulting removal are different findings.
        const references = findings.errors.filter(({ kind }) => kind === "reference");
        const declared = "AutoMovieCompilerRigReading.install";
        const admitted = "AutoMovieKinematicsStagingReading.read";
        assert.equal(references.filter(({ producer }) => producer === declared).length, 2);
        assert.equal(references.filter(({ producer }) => producer === admitted).length, 2);
        assert.deepEqual(
          references.map(({ producer, segments, reason, value, causes }) =>
            [producer, segments, reason, value, causes?.map((cause) => [cause.segments, cause.reason])]),
          ["west", "east"].flatMap((id, index) => {
            const segments = ["bodies", original.bodies.length + index, "rig"];
            const absent = `No rig "${id}" is declared here.`;
            return [
              [declared, segments, absent, id, [[segments, absent]]],
              [admitted, segments, `The rig of "${id}" was refused or not given. "${id}" is left out.`, id, undefined],
            ];
          }),
        );
        assert.equal(reports() - declaredAt, 1);
        const checked = executed.length;
        assert.deepEqual(compiler.staging.report(structuredClone(request)), findings);
        assert.equal(executed.length, checked);
        assert.ok(compiler.update(original).success);
        const fixed = compiler.staging.report(request);
        const cold = new AutoMovieCompiler();
        try {
          assert.ok(fixed.success);
          assert.deepEqual(fixed, cold.staging.report({ staging: structuredClone(original) }));
        } finally {
          cold.close();
        }
        assert.equal(reports() - declaredAt, 2);
        assert.ok(compiler.update(structuredClone(partial)).success);
        assert.deepEqual(compiler.staging.report(request), findings);
        assert.equal(reports() - declaredAt, 3);
      } finally {
        compiler.close();
      }
    }
  });

  test("reading loads at multiple instants prepares the load reader once", (): void => {
    // Only the preparation looks up which statement each relation of the
    // motion comes from. A reading takes the interval of the relation alone.
    let lookups: number = 0;
    let readers: number = 0;
    const { loads, database } = watchStaging({
      observe: ({ type, name }) => {
        if (type === "execute" && name === "stagingCompilation.loadReader") ++readers;
      },
      watch: ({ writeMotion }) => ({
        writeMotion: (unit, props) => {
          const written = writeMotion(unit, props);
          const relations = written.value.relations.map((relation) => ({
            ...relation,
            get statement() {
              ++lookups;
              return relation.statement;
            },
          }));
          return { ...written, value: { ...written.value, relations } };
        },
      }),
    });
    try {
      const at = (second: number, staging: IAutoMovieStaging = carries) => {
        const answer = read(database, (context) => loads(context, { staging, second, side: "right" }));
        assert.ok(answer.success);
        return answer.value;
      };
      let prepared: number = 0;
      for (const second of [0.25, 0.5, 1, 1.5]) {
        const [load, ...others] = at(second);
        assert.deepEqual(others, []);
        assert.ok(load !== null && load !== undefined);
        if (second === 1) {
          assert.ok(load.type === "loaded");
          assert.ok(Math.abs(load.force.y - 2 * 9.81) < 0.02);
        }
        if (prepared === 0) prepared = lookups;
        assert.ok(prepared > 0);
        assert.deepEqual([lookups, readers], [prepared, 1]);
      }
      assert.deepEqual(at(5), [null]);
      assert.deepEqual([lookups, readers], [prepared, 1]);
      // Another motion needs a reader of its own.
      const heavier: IAutoMovieStaging = { ...carries, gravity: { x: 0, y: -19.62, z: 0 } };
      for (const second of [0.5, 1]) {
        const [load] = at(second, heavier);
        if (second === 1) {
          assert.ok(load?.type === "loaded");
          assert.ok(Math.abs(load.force.y - 2 * 19.62) < 0.04);
        }
        assert.deepEqual([lookups, readers], [2 * prepared, 2]);
      }
    } finally {
      database.close();
    }
  });
});

// Each number identifies one declaration in the original 44-case staging matrix.
// Keep the report checks independent so a failed contact cannot hide later cases.
describe("contact, way, demand and unread fields of a compiled staging", () => {
  function check(index: number, name: string, declare: () => IAutoMovieStaging): void {
    test(`${name} [${index}/44]`, () => {
      const reader = createTrialReader(declare());
      const diagnostics = () => {
        if (index === 2 || index === 22)
          return trialPieces(reader, "person", 2.4724240609490096, ["leftAnkle.lift", "leftKnee.bend", "leftBall.lift"]);
        if (index === 3) return trialPieces(reader, "person", 1.935658079778605, ["leftElbow.roll", "rightElbow.roll"]);
        if (index === 8) return [0, 0.044].map((second) => ({ second, trunk: reader.frame("horse", null, second).position }));
        return undefined;
      };
      assert.deepEqual(reader.findings, [], reader.findings.length === 0 ? undefined :
        JSON.stringify({ findings: reader.findings, sample: diagnostics() }));
      for (const [id, statement] of reader.statements) {
        if (statement.type === "relation" || statement.type === "path" ||
            (statement.type === "goal" && statement.rank === 100)) {
          const answers = answersOf(reader, id);
          assert.deepEqual(answers, answers.map(() => "met"), id);
        }
      }
      for (const { statement, unread } of reader.compiled.report.statements)
        assert.deepEqual(unread, [], statement.path.join("/"));
    });
  }
  for (const [variant, offset] of [["base", 0], ["bare", 20]] as const) {
    for (const [index, stature, mass] of [[2, 1.75, 70], [5, 1.55, 52]] as const) {
      check(index + offset, `person-walk ${stature} ${variant}`, () => createPersonWalk(stature, mass, variant));
      if (variant === "base")
        check(index + 1, `person-glass ${stature}`, () => createPersonGlass(stature, mass, variant));
    }
    for (const [index, withers] of [[8, 1.655], [12, 1.42]] as const)
      check(index + offset, `horse-walk ${withers} ${variant}`, () => createHorseWalk(withers, variant));
  }
});
