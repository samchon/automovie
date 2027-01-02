import { AutoMovieFilmOperations } from "@automovie/film";
import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerFilm,
  IAutoMovieFilmView,
  IAutoMovieProductionReader,
  IAutoMovieStagingChangeSet,
  IAutoMovieStagingGroup,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieModelDeclaration,
  IAutoMovieRig,
  IAutoMovieSequence,
  IAutoMovieShot,
  IAutoMovieStagedLoad,
  IAutoMovieStaging,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionBounding,
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsRigMaking,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieCompiler } from "./AutoMovieCompiler";
import { AutoMovieCompilerStaging } from "./AutoMovieCompilerStaging";
import { AutoMovieCompilerMotionLoading } from "./services/AutoMovieCompilerMotionLoading";
import { AutoMovieCompilerMotionStoring } from "./services/AutoMovieCompilerMotionStoring";
import { AutoMovieCompilerPresentation } from "./services/AutoMovieCompilerPresentation";
import { AutoMovieCompilerRecording } from "./services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "./services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "./internal/records/createDatabase";
import { collectionKey } from "./internal/records/inputs/collectionKey";
import { createSession } from "./internal/session/createSession";
import { productionServices } from "./internal/session/productionServices";
import { createStorage } from "./internal/test/createStorage";
import { read } from "./internal/test/read";
import { cubeModel, saloonModel } from "./internal/test/saloonRooms";
import { stillFilm } from "./internal/test/stillFilm";
import { createRowRig } from "./internal/test/trial/createRowRig";
import { stageLimbWalk } from "./internal/test/trial/stageLimbWalk";
import { evaluateEnvironmentAxisChanges } from "./internal/staging-compilation/evaluateEnvironmentAxisChanges";

const still = { x: 0, y: 0, z: 0, w: 1 };
const origin = { position: { x: 0, y: 0, z: 0 }, rotation: still };
const ball: IAutoMovieRig = {
  type: "rig", id: "ball", links: [{
    id: "ball",
    mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } },
    solids: [],
  }],
};
const falls = (id: string, line: number = 1): IAutoMovieStaging => ({
  type: "staging", id,
  location: { file: "falls.ts", line, column: 1 },
  tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
  gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "stop" },
  bodies: [{
    id: "ball", rig: { type: "reference", target: "rig", id: "ball" },
    start: { in: { type: "world" }, place: { position: { x: 0, y: 5, z: 0 }, rotation: still } },
  }],
  statements: [{ type: "instant", id: "stop", location: { file: "falls.ts", line: line + 1, column: 1 }, at: { type: "second", second: 1 } }],
});

test("a motion edit changes the report identity and undo restores the original compile trace", () => {
  const original = falls("right");
  const changed = { ...original, gravity: { x: 0, y: -5, z: 0 } };
  const request = { staging: original.id };
  using cold = new AutoMovieCompiler({ capacity: 0 });
  using live = new AutoMovieCompiler();
  const trace = (compiler: AutoMovieCompiler) => compiler.trace(() => compiler.staging.compile(request));
  assert.ok(live.replace([ball, original]).success);
  const initial = trace(live);
  assert.ok(cold.replace([ball, changed]).success);
  const expected = trace(cold);
  assert.ok(initial.value.success && expected.value.success);
  assert.notEqual(initial.value.value.report.motion, expected.value.value.report.motion);
  assert.notDeepEqual(initial.value.value.motion, expected.value.value.motion);
  assert.ok(live.replace([ball, changed]).success);
  const edited = trace(live);
  assert.ok(live.replace([ball, original]).success);
  const undo = trace(live);
  assert.ok(initial.dependency.complete && expected.dependency.complete);
  assert.notEqual(initial.dependency.digest, expected.dependency.digest);
  assert.deepEqual(edited, expected);
  assert.deepEqual(undo, initial);
});

test("report dependencies use the declared play, independent of local edition numbers", () => {
  function capture(first: "other" | "motion" | "report", capacity: number) {
    using compiler = new AutoMovieCompiler({ capacity });
    assert.ok(compiler.replace([ball, falls("left"), falls("right")]).success);
    const request = { staging: "right" };
    if (first === "other") assert.ok(compiler.staging.report({ staging: "left" }).success);
    if (first === "motion") assert.ok(compiler.staging.motion(request).success);
    const trace = () => compiler.trace(() => compiler.staging.report(request));
    const result = trace();
    assert.ok(result.value.success && result.dependency.complete);
    assert.deepEqual(trace(), result);
    return result;
  }
  const first = capture("report", 2 ** 22);
  const probes = [0, 1, 2 ** 22].flatMap((capacity) =>
    (["other", "motion", "report"] as const).map((order) => capture(order, capacity)));
  for (const result of probes) assert.deepEqual(result.value, first.value);
  assert.deepEqual(probes.map((result) => result.dependency), probes.map(() => first.dependency));
  for (const warm of [false, true]) {
    using compiler = new AutoMovieCompiler();
    const request = { staging: "right" };
    const readReport = () => compiler.trace(() => compiler.staging.report(request));
    const staging = falls("right");
    assert.ok(compiler.replace([ball, staging]).success);
    if (warm) assert.ok(compiler.staging.motion(request).success);
    const before = readReport();
    assert.ok(compiler.replace([ball, { ...staging, gravity: { x: 0, y: -5, z: 0 } }]).success);
    const after = readReport();
    assert.ok(before.dependency.complete && after.dependency.complete);
    assert.notEqual(before.dependency.digest, after.dependency.digest);
    assert.ok(compiler.replace([ball, staging]).success);
    assert.deepEqual(readReport(), before);
  }
});

function blockRig(id: string, size: number, massKg: number): IAutoMovieRig {
  return {
    type: "rig",
    id,
    materials: [{ id: "wood", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: [{
      id: "block",
      mass: { mass: massKg, centre: { x: 0, y: size, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
      solids: [{ kind: "box", id: "box", material: "wood", halfExtents: { x: size, y: size, z: size }, transform: { position: { x: 0, y: size, z: 0 }, rotation: still } }],
    }],
    sites: [
      { id: "under", on: { type: "link", id: "block", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } }, surface: { type: "point" }, material: "wood" },
      { id: "over", on: { type: "link", id: "block", frame: { position: { x: 0, y: 2 * size, z: 0 }, rotation: still } }, surface: { type: "point" }, material: "wood" },
    ],
  };
}

function carryStaging(id: string, aboveRigId: string): IAutoMovieStaging {
  const at = (name: string): { readonly type: "instant"; readonly id: string } => ({ type: "instant", id: name });
  return {
    type: "staging",
    id,
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: at("stop"),
    bodies: [
      { id: "below", rig: blockRig("below-rig", 0.5, 5), fixed: true, start: { in: { type: "world" }, place: origin } },
      { id: "above", rig: { type: "reference", target: "rig", id: aboveRigId }, start: { in: { type: "body", body: "below", frame: "over" }, place: origin } },
    ],
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "mid", at: { type: "second", second: 1 } },
      { type: "instant", id: "stop", at: { type: "second", second: 2 } },
      {
        type: "path",
        id: "moves",
        during: { type: "interval", from: at("start"), to: at("stop") },
        pace: { type: "eased" },
        course: { type: "points", frame: { type: "body", body: "below" }, in: { type: "world" }, points: [{ place: { x: 1, y: 0, z: 0 } }], attitude: { type: "free" } },
      },
      {
        type: "relation",
        id: "stands",
        during: { type: "interval", from: at("start"), to: null },
        meet: "frames",
        lead: 1,
        a: { type: "body", body: "below", frame: "over" },
        b: { type: "body", body: "above", frame: "under" },
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
    ],
  };
}

type Declaration = IAutoMovieRig | IAutoMovieStaging | IAutoMovieModelDeclaration | IAutoMovieSuppliedModel;

/** Ask a new session that has seen no edit. */
function askNew<Value>(declarations: readonly Declaration[], ask: (compiler: AutoMovieCompiler) => Value): Value {
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.replace(declarations).success);
    return ask(compiler);
  } finally {
    compiler.close();
  }
}

describe("Stagings of a session", (): void => {
  test("a missing staging names the requesting product after removal and recovers on resubmission", () => {
    const compiler = new AutoMovieCompiler();
    const stage = falls("selected");
    const request = { staging: stage.id };
    const ask = () => [
      compiler.staging.motion(request),
      compiler.staging.compile(request),
      compiler.staging.report(request),
      compiler.staging.prepareLoads(request),
      compiler.staging.loads({ ...request, second: 0, side: "right" }),
    ] as const;
    try {
      assert.ok(compiler.replace([ball, stage]).success);
      const before = ask();
      assert.ok(before.every((answer) => answer.success));
      assert.ok(compiler.replace([ball, falls("other")]).success);
      const missing = ask();
      assert.deepEqual(missing.map((answer) => {
        assert.ok(!answer.success && answer.value === null);
        return answer.errors.map(({ producer, kind, feasible }) => [producer, kind, feasible]);
      }), ["motion", "compile", "report", "prepareLoads", "loads"].map((name) => [
        ["staging." + name, "reference", { kind: "alternatives", values: ["other"] }],
      ]));
      assert.ok(compiler.replace([ball, stage]).success);
      const after = ask();
      assert.deepEqual(after.slice(0, 3), before.slice(0, 3));
      assert.deepEqual(after[4], before[4]);
      const at = { second: 0, side: "right" } as const;
      assert.ok(before[3].value && after[3].value);
      assert.deepEqual(after[3].value.read(at), before[3].value.read(at));
    } finally {
      compiler.close();
    }
  });

  test.each([8, 16])("a walk shares one declaration read across reports and %i load samples", (count) => {
    const walk = stageLimbWalk("flat", "walk");
    const stage: IAutoMovieStaging = {
      ...walk,
      statements: [...walk.statements, ...Array.from({ length: count }, (_, index) => ({
        type: "instant" as const, id: "mark-" + index, at: { type: "second" as const, second: index / count },
      }))],
    };
    const executions: string[] = [];
    const session = createSession({
      observe({ type, name }) {
        if (type === "execute") executions.push(name);
      },
    }, productionServices);
    const { database } = session;
    try {
      const { staging } = session.open("");
      const request = { staging: stage.id };
      assert.ok(database.submit("", [stage]).success);
      const member = database.snapshot("")!.collections.get(collectionKey("staging"))!.members.get(stage.id)!;
      const fields = member.fields;
      let reads = 0;
      Object.defineProperty(member, "fields", {
        get() {
          ++reads;
          return fields;
        },
      });
      const compiled = staging.compile(request);
      assert.ok(compiled.value);
      const initial = reads;
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: compiled.value.motion });
      assert.ok(reader.success);
      const sample = () => [1.4, 0, 1, 1.4].flatMap((second) =>
        (["left", "right"] as const).map((side) => reader.value.read({ second, side, rates: true })));
      const original = sample();
      const loads = staging.prepareLoads(request);
      assert.ok(loads.value);
      const motion = staging.motion(request);
      assert.deepEqual(motion.value, compiled.value.motion);
      const report = staging.report(request);
      assert.deepEqual(report, { ...compiled, value: compiled.value.report });
      const afterProducts = reads;
      const events = executions.length;
      for (let i = 0; i < count; ++i) {
        const at = { second: [1.4, 0, 1.4, 0.9][i % 4]!, side: i % 2 ? "left" as const : "right" as const };
        assert.deepEqual(staging.loads({ ...request, ...at }), { ...loads, value: loads.value.read(at) });
        assert.deepEqual(staging.motion({ ...request, demand: { report: i % 2 === 0 } }), motion);
      }
      const repeated = reads - afterProducts;
      const calls = executions.slice(events);
      const keys = [...database.store.records.values()].filter(({ query }) =>
        query.name === "stagingCompilation.played" || query.name === "stagingCompilation.loadReader");
      const retained = keys.reduce((total, row) => total + (row.inputObjects?.size ?? 0), 0);
      assert.ok(database.submit("", [{ ...stage, report: ["corrections"] }]).success);
      const edited = staging.compile(request);
      assert.deepEqual(edited, askNew([{ ...stage, report: ["corrections"] }], (fresh) => fresh.staging.compile(request)));
      assert.equal(executions.filter((name) => name === "stagingCompilation.played").length, 1);
      assert.equal(executions.filter((name) => name === "stagingCompilation.loadReader").length, 1);
      database.close();
      assert.deepEqual(sample(), original);
      // The two records need only the selection and its empty scope. No body or statement is a key.
      assert.ok(initial > 0 && afterProducts === initial && repeated === 0 && retained <= 4 && calls.length === 0,
        JSON.stringify({ initial, afterProducts, repeated, retained, calls }));
    } finally {
      database.close();
    }
  });

  test("a declared staging and the same one used in place have one motion", (): void => {
    const staging = new AutoMovieCompilerStaging();
    assert.ok(staging.replace([ball, falls("falls")]).success);
    const declared = staging.compile({ staging: "falls" });
    const local = staging.compile({ staging: falls("falls") });
    staging.close();
    assert.ok(declared.success && local.success);
    assert.equal(declared.value.motion.digest, local.value.motion.digest);
  });

  test("a continued body starts with the place and the speed that it had", (): void => {
    const staging = new AutoMovieCompilerStaging();
    assert.ok(staging.replace([ball]).success);
    const base = falls("moves");
    const firstStaging: IAutoMovieStaging = {
      ...base,
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        ...base.statements,
        {
          type: "path",
          id: "drop",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "stop" } },
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: { type: "body", body: "ball" },
            in: { type: "world" },
            points: [{ place: { x: 0, y: 1, z: 0 } }],
            attitude: { type: "free" },
          },
        },
      ],
    };
    const first = staging.compile({ staging: firstStaging });
    assert.ok(first.success, first.success ? undefined : JSON.stringify(first.errors));
    const firstPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: first.value.motion });
    assert.ok(firstPlayer.success);
    const [handoff] = firstPlayer.value.read({ second: 0.5, side: "left", rates: true }).bodies;
    assert.ok(handoff?.type === "present" && handoff.velocities !== null);
    assert.ok(Math.abs(handoff.frames[1]! - 3) <= base.tolerance.distance, `${handoff.frames[1]} m`);
    assert.ok(handoff.velocities[1]! < -4, `${handoff.velocities[1]} m/s`);

    const { bodies: [body], ...rest } = falls("goes-on");
    assert.ok(body);
    const { start: _start, ...continued } = body;
    const second = staging.compile({
      staging: {
        ...rest,
        bodies: [continued],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          ...rest.statements,
          {
            type: "path",
            id: "continue",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "stop" } },
            pace: { type: "eased" },
            course: {
              type: "points",
              frame: { type: "body", body: "ball" },
              in: { type: "world" },
              points: [{ place: { x: 0, y: -1, z: 0 } }],
              attitude: { type: "free" },
            },
          },
        ],
      },
      continues: { motion: first.value.motion, second: 0.5 },
    });
    staging.close();
    assert.ok(second.success, second.success ? undefined : JSON.stringify(second.errors));
    const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: second.value.motion });
    assert.ok(player.success);
    const [read] = player.value.read({ second: 0, side: "right", rates: true }).bodies;
    assert.ok(read?.type === "present" && read.velocities !== null);
    // Continuing at 0.5 s carries the incoming place (3 m) and vertical speed smoothly across the join.
    assert.ok(Math.abs(read.frames[1]! - handoff.frames[1]!) <= rest.tolerance.distance, `${read.frames[1]} m`);
    assert.ok(
      Math.abs(read.velocities[1]! - handoff.velocities[1]!) <= 0.001 * Math.abs(handoff.velocities[1]!),
      `${read.velocities[1]} m/s vs ${handoff.velocities[1]} m/s`,
    );
  });

  test("two paths to one join keep their own picture history across playback and archive hits", async () => {
    let played = 0;
    using compiler = new AutoMovieCompiler({
      identity: () => ({ productionDigest: "p", compilerDigest: "c", runtime: "r", platform: "p", architecture: "a" }),
      observe({ type, name }) {
        if (type === "execute" && name === "stagingCompilation.played") ++played;
      },
    });
    assert.ok(compiler.replace([ball]).success);
    const path = (x: number) => {
      const first = falls("first");
      const answer = compiler.staging.motion({
        staging: {
          ...first,
          bodies: [{
            ...first.bodies[0]!, fixed: true,
            start: { in: { type: "world" }, place: { ...origin, position: { x, y: 0, z: 0 } } },
          }],
          statements: [
            ...first.statements,
            { type: "instant", id: "begin", at: { type: "second", second: 0 } },
            { type: "instant", id: "rest", at: { type: "second", second: 0.5 } },
            {
              type: "path", id: "arrive", pace: { type: "keyed" },
              during: { type: "interval", from: { type: "instant", id: "begin" }, to: { type: "instant", id: "stop" } },
              course: {
                type: "points", frame: { type: "body", body: "ball" }, in: { type: "world" },
                // Both paths finish with the same constant piece, even under exact state comparison.
                points: ["begin", "rest", "stop"].map((id) => ({
                  at: { type: "instant", id },
                  place: { x: id === "begin" ? x : 0, y: 0, z: 0 },
                  velocity: origin.position,
                })),
                attitude: { type: "free" },
              },
            },
          ],
        },
      });
      assert.ok(answer.success, JSON.stringify(answer.success ? [] : answer.errors));
      return answer.value;
    };
    const left = path(-1);
    const right = path(1);
    assert.notEqual(left.digest, right.digest);
    const { start: _start, ...continued } = falls("on").bodies[0]!;
    const staging = { ...falls("on"), bodies: [continued] };
    const storage = createStorage();
    played = 0;
    const digests = new Set<string>();
    const storageReads: string[] = [];
    for (const motion of [left, right]) {
      const props = { staging, continues: { motion, second: 1 } };
      const only = compiler.staging.motion(props);
      const compiled = compiler.staging.compile(props);
      const kept = await compiler.staging.keep(props, storage);
      assert.ok(only.success && compiled.success && kept.success);
      storageReads.push(kept.value.type);
      for (const next of [only.value, compiled.value.motion, kept.value.compilation.motion]) {
        digests.add(next.digest);
        assert.equal(next.history?.motion, motion);
        assert.equal(next.history?.second, 1);
        assert.deepEqual(next.history?.bodies, [0]);
      }
    }
    const state = (motion: typeof left) =>
      AutoMovieKinematicsMotionPlaying.state({ motion, second: 1, side: "left" });
    assert.deepEqual(state(left), state(right));
    assert.deepEqual({ played, storageReads, digests: digests.size }, {
      played: 1, storageReads: ["rebuilt", "restored"], digests: 1,
    });
    const late = compiler.staging.motion({ staging, continues: { motion: left, second: 2 } });
    assert.equal(late.success, false);
    assert.equal(late.value?.history?.second, 1);
    const reset = compiler.staging.motion({ staging: falls("on"), continues: { motion: left, second: 1 } });
    assert.ok(reset.success);
    assert.equal(reset.value.history, undefined);
  });

  test("every question that goes on from one second of a motion reads its join once, and tells the same of it", async (): Promise<void> => {
    let joins: number = 0;
    const compiler = new AutoMovieCompiler({
      identity: () => ({ productionDigest: "p", compilerDigest: "c", runtime: "r", platform: "p", architecture: "a" }),
      observe: ({ type, name }) => { if (type === "execute" && name === "stagingCompilation.join") ++joins; },
    });
    try {
      assert.ok(compiler.replace([ball, falls("falls")]).success);
      const motion = compiler.staging.motion({ staging: "falls" }).value!;
      const { start: _start, ...continued } = falls("on").bodies[0]!;
      const staging: IAutoMovieStaging = { ...falls("on"), bodies: [continued] };
      const ask = (second: number, from = motion) => {
        const props = { staging, continues: { motion: from, second } };
        return [
          compiler.staging.motion(props), compiler.staging.compile(props), compiler.staging.report(props),
          compiler.staging.prepareLoads(props), compiler.staging.loads({ ...props, second: 0.5, side: "left" }),
        ].map((answer) => [...(answer.success ? [] : answer.errors), ...(answer.warnings ?? [])]
          .filter(({ segments }) => segments[0] === "continues").map(({ kind }) => kind));
      };
      assert.deepEqual([ask(0.5), joins], [[[], [], [], [], []], 1]);
      assert.deepEqual([ask(0.5, structuredClone(motion)), joins], [[[], [], [], [], []], 1]);
      // The motion ends after one second. What is wrong with the join is told by every answer, kept or not.
      for (let round: number = 0; round < 2; ++round)
        assert.deepEqual([ask(5), joins], [Array.from({ length: 5 }, () => ["range"]), 2]);

      // A motion that is another one, but alike at the join, leaves the stored result right.
      const storage = createStorage();
      for (const [digest, type] of [[motion.digest, "rebuilt"], ["another behind the join", "restored"]] as const) {
        const kept = await compiler.staging.keep({ staging, continues: { motion: { ...motion, digest }, second: 0.5 } }, storage);
        assert.deepEqual([kept.success, kept.value?.type], [true, type]);
      }
      assert.equal(joins, 3);
    } finally {
      compiler.close();
    }
  });

  test("a name that is not declared is refused with those that are", (): void => {
    const staging = new AutoMovieCompilerStaging();
    assert.ok(staging.replace([ball, falls("falls")]).success);
    const missing = staging.compile({ staging: "rises" });
    staging.close();
    assert.ok(!missing.success);
    const [error] = missing.errors;
    assert.equal(error?.kind, "reference");
    assert.deepEqual(error?.feasible, { kind: "alternatives", values: ["falls"] });
  });

  test("after each edit every staging answers as in a new session", (): void => {
    const inline: IAutoMovieStaging = {
      ...falls("inline", 20),
      bodies: [{
        id: "ball",
        rig: { ...ball, id: "scoped-ball", location: { file: "inline.ts", line: 20, column: 1 } },
        start: { in: { type: "world" }, place: { position: { x: 0, y: 3, z: 0 }, rotation: still } },
      }],
    };
    const compiler = new AutoMovieCompiler();
    try {
      for (const stagings of [
        [falls("one", 10), inline],
        [falls("one", 10), falls("two", 30)],
        [falls("two", 30), falls("one", 99)],
      ]) {
        const declarations: readonly Declaration[] = [ball, ...stagings];
        assert.ok(compiler.replace(declarations).success);
        for (const { id } of stagings)
          assert.deepEqual(compiler.staging.compile({ staging: id }), askNew(declarations, (fresh) => fresh.staging.compile({ staging: id })));
      }
    } finally {
      compiler.close();
    }
  });

  test("a removed staging is refused with those that are left, in their order", (): void => {
    const staging = new AutoMovieCompilerStaging();
    try {
      assert.ok(staging.replace([ball, falls("gone"), falls("one"), falls("two")]).success);
      assert.ok(staging.compile({ staging: "gone" }).success);
      for (const order of [["one", "two"], ["two", "one"]]) {
        assert.ok(staging.replace([ball, ...order.map((id) => falls(id))]).success);
        const missing = staging.compile({ staging: "gone" });
        assert.ok(!missing.success);
        assert.equal(missing.errors[0]?.kind, "reference");
        assert.deepEqual(missing.errors[0]?.feasible, { kind: "alternatives", values: order });
      }
    } finally {
      staging.close();
    }
  });

  test("a staging that only moved in its file is told at its new line and not solved again", (): void => {
    const executed: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      assert.ok(compiler.replace([ball, falls("falls", 10)]).success);
      const before = compiler.staging.compile({ staging: "falls" });
      assert.ok(before.success);
      assert.equal(before.value.report.statements[0]?.location?.line, 11);
      assert.ok(executed.includes("stagingCompilation.played"));

      executed.splice(0);
      assert.ok(compiler.replace([ball, falls("falls", 99)]).success);
      const moved = compiler.staging.compile({ staging: "falls" });
      assert.ok(moved.success);
      assert.equal(moved.value.report.statements[0]?.location?.line, 100);
      assert.deepEqual(executed.filter((name) => ["played", "motion", "pose"].some((part) => name === `stagingCompilation.${part}`)), []);
    } finally {
      compiler.close();
    }
  });

  test("a staging whose rig went away compiles again when the rig returns", (): void => {
    const staging = new AutoMovieCompilerStaging();
    try {
      assert.ok(staging.replace([ball, falls("falls")]).success);
      const before = staging.compile({ staging: "falls" });
      assert.ok(before.success);
      assert.ok(staging.replace([falls("falls")]).success);
      const missing = staging.compile({ staging: "falls" });
      assert.ok(!missing.success);
      assert.ok(missing.errors.some(({ kind }) => kind === "reference"));
      assert.ok(staging.replace([ball, falls("falls")]).success);
      assert.deepEqual(staging.compile({ staging: "falls" }), before);
    } finally {
      staging.close();
    }
  });

  test("a refused declaration keeps its accepted version, beside the siblings that came and went", async (): Promise<void> => {
    const unrelated: IAutoMovieStaging = {
      type: "staging",
      id: "unrelated",
      location: { file: "other.ts", line: 1, column: 1 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "stop" },
      bodies: [{ id: "inline", rig: ball, start: { in: { type: "world" }, place: { position: { x: 0, y: 2, z: 0 }, rotation: still } } }],
      statements: [{ type: "instant", id: "stop", location: { file: "other.ts", line: 2, column: 1 }, at: { type: "second", second: 1 } }],
    };
    const runs: string[] = [];
    const identity = () => ({
      compilerDigest: "v1",
      productionDigest: "p1",
      runtime: "node",
      platform: "win32",
      architecture: "x64",
    });
    const compiler = new AutoMovieCompiler({
      identity,
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    try {
      assert.ok(compiler.replace([ball, falls("goes"), falls("stays"), unrelated]).success);
      const warmStays = compiler.staging.compile({ staging: "stays" });
      const warmSibling = compiler.staging.compile({ staging: "unrelated" });
      assert.ok(warmStays.success && warmSibling.success);
      const pinned = compiler.pin();
      try {
        const refused = {
          ...ball,
          location: { file: "bad.ts", line: 7, column: 2 },
          extra: (): void => {},
        } as unknown as IAutoMovieRig;
        const mixed = compiler.replace([refused, falls("stays"), falls("comes"), unrelated]);
        assert.ok(!mixed.success);
        assert.equal(mixed.errors[0]?.kind, "function");
        assert.deepEqual(mixed.errors[0]?.segments, [0, "extra"]);
        assert.deepEqual(mixed.errors[0]?.sources, [{ file: "bad.ts", line: 7, column: 2 }]);
        assert.ok(!compiler.staging.compile({ staging: "goes" }).success);

        // Dependent staging keeps usable old motion WITH the retained admission error,
        // matching cold replay of the same acceptance + rejection (never a clean session).
        const rejectedComes = compiler.staging.compile({ staging: "comes" });
        assert.equal(rejectedComes.success, false);
        assert.ok(rejectedComes.value !== null);
        assert.equal(rejectedComes.errors.length, 1);
        assert.equal(rejectedComes.errors[0]?.kind, "function");
        assert.deepEqual(rejectedComes.errors[0]?.sources, [{ file: "bad.ts", line: 7, column: 2 }]);
        const cleanBaseline = askNew([ball, falls("comes")], (fresh) => fresh.staging.compile({ staging: "comes" }));
        assert.ok(cleanBaseline.success);
        assert.deepEqual(rejectedComes.value, cleanBaseline.value);

        const coldReplay = new AutoMovieCompiler();
        try {
          assert.ok(coldReplay.replace([ball]).success);
          assert.equal(coldReplay.replace([refused, falls("comes")]).success, false);
          assert.deepEqual(rejectedComes, coldReplay.staging.compile({ staging: "comes" }));
        } finally {
          coldReplay.close();
        }

        // Pre-edit pin and unaffected sibling remain clean (`success: true`).
        assert.deepEqual(pinned.staging.compile({ staging: "stays" }), warmStays);
        assert.deepEqual(compiler.staging.compile({ staging: "unrelated" }), warmSibling);

        // Keep/restore on the rejected state retains usable motion + admission error cleanly.
        const storage = createStorage();
        const keptRefused = await compiler.staging.keep({ staging: "comes" }, storage);
        assert.equal(keptRefused.success, false);
        assert.ok(keptRefused.value !== null);
        assert.deepEqual(keptRefused.value.compilation, cleanBaseline.value);
        assert.equal(keptRefused.errors.length, 1);
        assert.equal(keptRefused.errors[0]?.kind, "function");
        assert.deepEqual(keptRefused.errors[0]?.sources, [{ file: "bad.ts", line: 7, column: 2 }]);

        // Clean repair with identical accepted bytes clears the error with zero motion recomputation.
        const playedBeforeRepair: number = runs.filter((n) => n === "stagingCompilation.played").length;
        assert.ok(compiler.replace([ball, falls("stays"), falls("comes"), unrelated]).success);
        const repairedComes = compiler.staging.compile({ staging: "comes" });
        assert.deepEqual(repairedComes, cleanBaseline);
        assert.equal(runs.filter((n) => n === "stagingCompilation.played").length, playedBeforeRepair);
      } finally {
        pinned.release();
      }
    } finally {
      compiler.close();
    }
  });

  test("a declared and a supplied model of one id replace each other", (): void => {
    const prop = (width: number): IAutoMovieModelDeclaration => ({
      type: "model",
      id: "prop",
      name: "Prop",
      draw: { family: "box", units: {} },
      physics: null,
      parts: [{ id: "body", shape: { type: "box", width, height: 1, depth: 1 } }],
    });
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.replace([prop(2)]).success);
      const scene = compiler.model.product("prop", { type: "scene" });
      assert.ok(scene.success);
      const { id: _id, ...model } = scene.value;
      const supplied: IAutoMovieSuppliedModel = { type: "supplied-model", id: "prop", source: { type: "asset", model } };
      const target = { target: "supplied-model", id: "prop" } as const;
      assert.ok(compiler.replace([supplied]).success);
      const extent = compiler.model.product(target, { type: "restExtent" });
      assert.ok(extent.success);
      assert.deepEqual(extent, askNew([supplied], (fresh) => fresh.model.product(target, { type: "restExtent" })));
      assert.ok(compiler.replace([prop(5)]).success);
      const wide = compiler.model.product("prop", { type: "restExtent" });
      assert.ok(wide.success);
      assert.deepEqual(wide, askNew([prop(5)], (fresh) => fresh.model.product("prop", { type: "restExtent" })));
    } finally {
      compiler.close();
    }
  });

  const released = (rig: IAutoMovieRig, axes: "open" | "aligned" | "opposed"): IAutoMovieStaging => {
    const base = carryStaging("transit", rig.id);
    return {
      ...base,
      statements: base.statements.map((one) => one.type === "relation" ? {
        ...one,
        during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "mid" } },
        hold: axes === "open" ? one.hold : {},
        b: axes === "aligned"
          ? { type: "offset", from: one.b, by: { position: origin.position, rotation: { x: 1, y: 0, z: 0, w: 0 } } }
          : one.b,
      } : one),
    };
  };

  test("opposing site normals need a half turn when all axes are held", (): void => {
    for (const axes of ["open", "aligned", "opposed"] as const) {
      const size = 0.1;
      const rig = blockRig("cargo", size, 2);
      const stage = released(rig, axes);
      const compiler = new AutoMovieCompiler();
      try {
        assert.ok(compiler.replace([rig, stage]).success);
        const motion = compiler.staging.motion({ staging: stage.id });
        const loads = compiler.staging.prepareLoads({ staging: stage.id });
        assert.ok(motion.value && loads.value);
        if (axes === "opposed") {
          assert.ok(!motion.success && !loads.success);
          assert.deepEqual(motion.errors, loads.errors);
          assert.equal(motion.errors.length, 1);
          const [error] = motion.errors;
          assert.equal(error!.kind, "conflict");
          assert.deepEqual(error!.segments, ["bodies", 1]);
          const overlap = error!.value;
          assert.ok(Array.isArray(overlap) && overlap[0] === 1);
          assert.ok(Math.abs(overlap[1] - 2 * size) < stage.tolerance.distance);
        } else assert.ok(motion.success && loads.success);

        const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: motion.value });
        assert.ok(player.success);
        const sample = player.value.read({ second: 1, side: "left" });
        const body = sample.bodies[1]!;
        assert.ok(body.type === "present");
        // The box extends along its local +Y from the site at its lower face.
        const up = 1 - 2 * (body.frames[3]! * body.frames[3]! + body.frames[5]! * body.frames[5]!);
        assert.equal(up, axes === "opposed" ? -1 : 1);
        assert.deepEqual(loads.value.read({ second: 1, side: "right" }), [null]);
      } finally {
        compiler.close();
      }
    }
  });

  test("zero angular rate at release is local to the boundary of the free motion", (): void => {
    const rig = blockRig("cargo", 0.1, 2);
    const stage = released(rig, "open");
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.replace([rig, stage]).success);
      const motion = compiler.staging.motion({ staging: stage.id });
      assert.ok(motion.success);
      const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: motion.value });
      assert.ok(player.success);
      const free = motion.value.bodies[1]!.placements.find((one) => one.interval.start === 1);
      assert.ok(free?.type === "free");
      const attitude = motion.value.curves[free.attitude]!;
      const at = (second: number, side: "left" | "right") => {
        const body = player.value.read({ second, side, rates: true }).bodies[1]!;
        assert.ok(body.type === "present" && body.velocities);
        return { frame: body.frames, turn: body.velocities.subarray(3) };
      };
      const before = at(1, "left");
      const after = at(1, "right");
      assert.deepEqual(before.frame, after.frame);
      assert.ok(before.turn.every((value) => value === 0) && after.turn.every((value) => value === 0));
      const rate = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, 1, "right", new Float64Array(4), rate);
      assert.ok(rate.every((value) => value === 0));
      // A subsequent impact may turn the load. Seeking past it cannot change the release.
      const later = at(1.5, "right");
      assert.ok(later.frame[0]! > after.frame[0]!);
      assert.deepEqual(at(1, "right"), after);
      assert.deepEqual(at(1, "left"), before);
    } finally {
      compiler.close();
    }
  });

  test("a load keeps the speed of its carrier, whether it is released there or held on", (): void => {
    const mass = 2;
    for (const [release, direction] of [[true, 1], [false, -1]] as const) {
      const rig = blockRig("cargo", 0.1, mass);
      const base = release ? released(rig, "open") : carryStaging("transit", rig.id);
      const stage: IAutoMovieStaging = {
        ...base,
        statements: base.statements.map((one) => one.type === "path" && one.course.type === "points"
          ? { ...one, course: { ...one.course, points: [{ place: { x: direction, y: 0, z: 0 } }] } }
          : one),
      };
      const compiler = new AutoMovieCompiler();
      try {
        assert.ok(compiler.replace([stage, rig]).success);
        const motion = compiler.staging.motion({ staging: stage.id });
        const loads = compiler.staging.prepareLoads({ staging: stage.id });
        assert.ok(motion.success && loads.success);
        const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: motion.value });
        assert.ok(player.success);
        const [left, right] = (["left", "right"] as const).map((side) => {
          const label = `${release ? "released" : "held"}, ${side}`;
          const { bodies: [carrier, cargo], relations } = player.value.read({ second: 1, side, rates: true });
          assert.ok(carrier?.type === "present" && cargo?.type === "present" && carrier.velocities && cargo.velocities);
          assert.ok(Math.abs(cargo.frames[0]! - direction / 2) <= stage.tolerance.distance, `${label}: ${cargo.frames[0]} m along the way`);
          assert.ok(Math.abs(cargo.frames[1]! - 1) <= stage.tolerance.distance, `${label}: ${cargo.frames[1]} m high`);
          assert.ok(cargo.velocities.subarray(3).every((rate) => rate === 0), `${label}: turns`);
          // One metre in two seconds, eased in three cubic pieces: 1.829 times the mean speed in the middle.
          assert.ok(Math.abs(carrier.velocities[0]! - direction * 1.829 * 0.5) <= 0.001, `${label}: ${carrier.velocities[0]} m/s`);

          const isBorne = !release || side === "left";
          assert.equal(relations.length, isBorne ? 1 : 0, label);
          const [load] = loads.value.read({ second: 1, side });
          if (isBorne) {
            assert.ok(load?.type === "loaded", label);
            assert.ok(Math.abs(load.force.y - mass * 9.81) < 0.02 && Math.abs(load.force.x) < 0.02, `${label}: ${JSON.stringify(load.force)}`);
            assert.ok(Math.abs(load.point.y - 1) < 0.001, label);
          } else assert.equal(load, null, label);
          return { carrier: carrier.velocities[0]!, cargo: cargo.velocities[0]! };
        });
        // Across the clock tolerance, a 0.02 N force residual contributes at most this impulse.
        const impulse = 0.02 * stage.tolerance.time;
        for (const speed of [left!.carrier, right!.carrier, right!.cargo])
          assert.ok(mass * Math.abs(speed - left!.cargo) <= impulse, JSON.stringify({ release, left, right }));
      } finally {
        compiler.close();
      }
    }
  });

  test("a box that is released on its slowing carrier rides on without turning", (): void => {
    // The box is not free, it rests on the carrier, which slows by less than 2 m/s^2. Friction of 0.5
    // holds it up to 0.5 x 9.81 = 4.9 m/s^2. It would tip only at 9.81 m/s^2, because its mass lies as
    // high above the carrier as its edge lies beside it. So it rides on upright.
    const rig = blockRig("cargo", 0.1, 2);
    const stage = released(rig, "open");
    const motion = askNew([stage, rig], (compiler) => compiler.staging.motion({ staging: stage.id }));
    assert.ok(motion.success);
    const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: motion.value });
    assert.ok(player.success);
    const at = (second: number): { readonly attitude: Float64Array; readonly rate: Float64Array } => {
      const cargo = player.value.read({ second, side: "right", rates: true }).bodies[1]!;
      assert.ok(cargo.type === "present" && cargo.velocities);
      return { attitude: cargo.frames.subarray(3, 7), rate: cargo.velocities.subarray(3) };
    };
    const start = at(1).attitude;
    for (const second of [1.1, 1.3, 1.6]) {
      const { attitude, rate } = at(second);
      const cosine = Math.abs(attitude.reduce((sum, value, index) => sum + value * start[index]!, 0));
      const degrees = (2 * AutoMovieGeometryMath.acos(Math.min(1, cosine)) * 180) / Math.PI;
      assert.ok(degrees <= stage.tolerance.angle, `turned by ${degrees} degrees at ${second} s, at ${Array.from(rate).join(", ")} rad/s`);
    }
  });

  test("a point bears an accelerated mass only when the force line passes through its centre", (): void => {
    const original = blockRig("cargo", 0.1, 2);
    const link = original.links[0]!;
    assert.ok(link.mass);
    const { mass } = link.mass;
    const centred: IAutoMovieRig = { ...original, links: [{ ...link, mass: { ...link.mass, centre: origin.position } }] };
    for (const [label, rig, isMoved] of [
      ["at rest", original, false], ["beside the centre", original, true], ["through the centre", centred, true],
    ] as const) {
      const base = released(rig, "open");
      const stage: IAutoMovieStaging = { ...base, statements: base.statements.filter((one) => isMoved || one.type !== "path") };
      const compiler = new AutoMovieCompiler();
      try {
        assert.ok(compiler.replace([stage, rig]).success);
        const motion = compiler.staging.motion({ staging: stage.id });
        const loads = compiler.staging.prepareLoads({ staging: stage.id });
        assert.ok(motion.success && loads.success);
        const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: motion.value });
        assert.ok(player.success);
        const speed = (second: number): number => {
          const cargo = player.value.read({ second, side: "left", rates: true }).bodies[1]!;
          assert.ok(cargo.type === "present" && cargo.velocities);
          // No angular acceleration can absorb a moment.
          assert.ok(cargo.velocities.subarray(3).every((rate) => rate === 0));
          return cargo.velocities[0]!;
        };
        for (const [second, side] of [[0, "right"], [0.5, "right"], [23 / 24, "right"], [59 / 60, "left"], [1, "left"]] as const) {
          const at = `${label} at ${second} s`;
          // The way begins and is fastest without acceleration. Between, the speed is quadratic, so its middle difference is exact.
          const isAccelerated = isMoved && second > 0 && second < 1;
          const acceleration = isAccelerated ? (speed(second + 0.01) - speed(second - 0.01)) / 0.02 : 0;
          if (isAccelerated) assert.ok(mass * acceleration > 0.02, `${at}: ${acceleration} m/s^2`);
          const read = loads.value.read({ second, side });
          // The moment h m a of a mass that lies h above its point has nothing to bear it.
          if (isAccelerated && rig === original)
            assert.deepEqual(read, [{ type: "unknown", missing: "contacts that can bear what relation stands holds" }], at);
          else {
            const [load] = read;
            assert.ok(read.length === 1 && load?.type === "loaded", at);
            assert.ok(Math.abs(load.force.y - mass * 9.81) < 0.02 && Math.abs(load.force.x - mass * acceleration) < 0.02, `${at}: ${JSON.stringify(load.force)}`);
            assert.ok(Math.abs(load.point.y - 1) < 0.001, at);
          }
        }
        assert.deepEqual(loads.value.read({ second: 1, side: "right" }), [null], label);
      } finally {
        compiler.close();
      }
    }
  });

  test("the load plan follows its rig across a release, whatever the order of the reads and the report", (): void => {
    const initial = blockRig("cargo", 0.1, 2);
    const stage = released(initial, "open");
    const request = { staging: stage.id };
    const events: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        events.push(`${type} ${name}`);
      },
    });
    const work = (name: string, type = "execute"): number =>
      events.filter((event) => event === `${type} stagingCompilation.${name}`).length;
    const preparations = (): number[] => [work("played"), work("loadReader"), work("report")];
    const times = [
      [2, "left"], [1 + 1 / 60, "left"], [1, "right"], [1, "left"],
      [23 / 24, "right"], [0, "right"], [1, "left"], [1 + 1 / 24, "right"],
      [59 / 60, "left"], [1, "right"], [0.5, "right"], [0, "left"],
      [2, "right"], [-1, "right"], [3, "left"],
    ] as const;
    // One reader of a new session, read in the opposite order.
    const reference = (rig: IAutoMovieRig) => askNew(structuredClone([stage, rig]), (fresh) => {
      const reader = fresh.staging.prepareLoads(request);
      assert.ok(reader.success);
      const read = [...times].reverse().map(([second, side]) => reader.value.read({ second, side })).reverse();
      return read.map((value) => ({ ...reader, value }));
    });
    try {
      assert.ok(compiler.replace([initial, stage]).success);
      assert.deepEqual(preparations(), [0, 0, 0]);
      const first = compiler.staging.prepareLoads(request);
      assert.ok(first.success);
      assert.deepEqual(preparations(), [1, 1, 0]);
      const before = reference(initial);
      assert.deepEqual(first.warnings, before[0]!.warnings);
      assert.ok(compiler.replace([structuredClone(stage), structuredClone(initial), ball]).success);
      const clone = compiler.staging.prepareLoads(structuredClone(request));
      assert.ok(clone.success);
      assert.ok(compiler.update({ ...stage, report: ["corrections"] }).success);
      const reviewed = compiler.staging.prepareLoads({ ...request, demand: { report: true } });
      assert.ok(reviewed.success);
      assert.deepEqual(preparations(), [1, 1, 0]);
      assert.equal(work("loadReader", "reuse"), 2);

      const edited = blockRig(initial.id, 0.2, 7);
      assert.ok(compiler.update(edited).success);
      assert.deepEqual(preparations(), [1, 1, 0]);
      const next = compiler.staging.prepareLoads(request);
      assert.ok(next.success);
      assert.deepEqual(preparations(), [2, 2, 0]);
      const after = reference(edited);
      assert.deepEqual(next.warnings, after[0]!.warnings);
      const sample = (): void => {
        const start = events.length;
        for (const [i, [second, side]] of times.entries()) {
          const time = { second, side };
          assert.deepEqual(first.value.read(time), before[i]!.value);
          assert.deepEqual(next.value.read(time), after[i]!.value);
          assert.deepEqual(clone.value.read(time), before[i]!.value);
          assert.deepEqual(reviewed.value.read(time), before[i]!.value);
        }
        assert.equal(events.length, start);
      };
      sample();
      const misses: string[] = [];
      for (const [i, [second, side]] of times.entries()) {
        const direct = compiler.staging.loads({ ...request, second, side });
        assert.deepEqual(direct, after[i]);
        for (const [result, mass] of [[before[i]!, 2], [after[i]!, 7]] as const) {
          if (second > 0 && second < 1) {
            // The mass lies h above its point, which cannot take the moment h m a of the acceleration.
            const [load] = result.value;
            if (result.value.length === 1 && load?.type === "unknown" &&
              load.missing === "contacts that can bear what relation stands holds") continue;
          } else if ((second === 0 && side === "right") || (second === 1 && side === "left")) {
            const [load] = result.value;
            if (load?.type === "loaded" && Math.abs(load.force.y - mass * 9.81) < 0.02 && Math.abs(load.point.y - 1) < 0.001)
              continue;
          } else if (result.value.length === 1 && result.value[0] === null) continue;
          misses.push(JSON.stringify({ second, side, mass, loads: result.value }));
        }
      }
      assert.equal(work("loadReader", "reuse"), 2 + times.length);
      assert.deepEqual(preparations(), [2, 2, 0]);
      assert.ok(compiler.update(structuredClone(initial)).success);
      for (const [i, [second, side]] of times.entries())
        assert.deepEqual(compiler.staging.loads({ ...request, second, side }), before[i]);
      assert.deepEqual(preparations(), [3, 3, 0]);
      compiler.close();
      sample();
      assert.deepEqual(misses, []);
    } finally {
      compiler.close();
    }
  });

  describe("the first load of each play of a named staging", () => {
    const cargo = blockRig("cargo", 0.1, 2);
    const base = released(cargo, "open");
    const first = base.statements.find((row) => row.type === "relation");
    assert.ok(first);
    const other: typeof first = {
      ...first, id: "rests",
      a: { type: "body", body: "support", frame: "over" },
      b: { type: "body", body: "parcel", frame: "under" },
    };
    const clock = base.statements.filter((row) => row.type === "instant");
    const stage: IAutoMovieStaging = {
      ...base,
      bodies: [
        ...base.bodies,
        { id: "support", rig: blockRig("shelf", 0.5, 5), fixed: true,
          start: { in: { type: "world" }, place: { ...origin, position: { x: 3, y: 0, z: 0 } } } },
        { id: "parcel", rig: blockRig("package", 0.1, 7),
          start: { in: { type: "body", body: "support", frame: "over" }, place: origin } },
      ],
      statements: [...clock, first, other],
    };
    const sequence = stillFilm(100, 0);
    const play = sequence.entries[0];
    assert.ok(play?.type === "play" && play.shot.type === "shot");
    const shot = play.shot;
    const film: IAutoMovieSequence = {
      ...sequence,
      entries: ["a", "b"].map((id) => ({
        ...play, id, shot: {
          ...shot, id: `shot-${id}`,
          scene: { type: "scene", id: `scene-${id}`, name: null, environment: null,
            staging: { type: "reference", target: "staging", id: stage.id } },
        },
      })),
    };

    function prepare(source: IAutoMovieCompilerFilm): IAutoMovieProductionReader {
      const result = source.prepare(film.id);
      assert.ok(result.success);
      return result.value;
    }

    function stale(reader: IAutoMovieProductionReader, id: string) {
      const result = reader.stagingLoads(id, 1, "left");
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.deepEqual(result.errors.map(({ kind, causes }) =>
        [kind, causes?.map((cause) => [cause.domain, cause.kind])]), [["stale", [["compiler", "stale"]]]]);
      assert.deepEqual(reader.stagingLoads(id, 1, "right"), result);
      return result;
    }

    function reference(input: IAutoMovieStaging, reversed: boolean) {
      using fresh = new AutoMovieCompiler();
      assert.ok(fresh.replace([cargo, input, film]).success);
      const reader = prepare(fresh.film);
      const staged = reader.staging("a");
      assert.ok(staged.success);
      const { relations, bodies } = staged.value.motion;
      const expected = [
        { statement: "stands", owner: "above", x: 0, mass: 2 },
        { statement: "rests", owner: "parcel", x: 3, mass: 7 },
      ];
      if (reversed) expected.reverse();
      const active = reader.stagingLoads("a", 1, "left");
      const inactive = reader.stagingLoads("a", 1, "right");
      assert.ok(active.success && inactive.success);
      assert.deepEqual(inactive.value, [null, null]);
      assert.equal(active.value.length, expected.length);
      assert.equal(relations.length, expected.length);
      for (const [slot, { statement, owner, x, mass }] of expected.entries()) {
        const relation = relations[slot]!;
        assert.deepEqual(relation.statement.path, [statement]);
        assert.ok(relation.b.type === "fixed");
        assert.equal(bodies[relation.b.body]?.id, owner);
        const load = active.value[slot];
        assert.ok(load?.type === "loaded");
        assert.ok(Math.abs(load.point.x - x) < input.tolerance.distance);
        assert.ok(Math.abs(load.force.y + mass * input.gravity.y) < 0.02);
      }
      return { active, inactive, relations };
    }

    for (const [change, next] of [
      ["order", { ...stage, statements: [...clock, other, first] }],
      ["gravity", { ...stage, gravity: { ...stage.gravity, y: -5 } }],
    ] as const) test(`keeps the original relation slots across a change of ${change} and undo`, () => {
      const before = reference(stage, false);
      const after = reference(next, change === "order");
      assert.notDeepEqual(before.active.value, after.active.value);
      using compiler = new AutoMovieCompiler();
      assert.ok(compiler.replace([cargo, stage, film]).success);
      const one = prepare(compiler.film);
      const two = prepare(compiler.film);
      const untouched = prepare(compiler.film);
      const pin = compiler.pin();
      const pinned = prepare(pin.film);
      assert.deepEqual(one.stagingLoads("a", 1, "left"), before.active);
      assert.deepEqual(two.stagingLoads("b", 1, "right"), before.inactive);
      const edit = compiler.update(next);
      assert.ok(edit.success && edit.value);
      const retained = compiler.film.prepare(one);
      assert.ok(retained.success);
      const refused = stale(retained.value, "b");
      assert.deepEqual(stale(one, "b"), refused);
      stale(two, "a");
      stale(pinned, "a");
      const original = pin.staging.loads({ staging: stage.id, second: 1, side: "left" });
      assert.ok(original.success);
      assert.deepEqual(original.value, before.active.value);
      pin.release();
      const current = prepare(compiler.film);
      assert.deepEqual(current.stagingLoads("a", 1, "right"), after.inactive);
      assert.deepEqual(current.stagingLoads("a", 1, "left"), after.active);
      assert.deepEqual(current.staging("a").value?.motion.relations, after.relations);
      const undo = compiler.update(stage);
      assert.ok(undo.success && undo.value);
      assert.deepEqual(stale(one, "b"), refused);
      stale(untouched, "a");
      stale(current, "b");
      assert.deepEqual(prepare(compiler.film).stagingLoads("b", 1, "left"), before.active);
      compiler.close();
      assert.deepEqual(one.staging("b").value?.motion.relations, before.relations);
      assert.deepEqual(one.stagingLoads("a", 1, "right"), before.inactive);
      assert.deepEqual(two.stagingLoads("b", 1, "left"), before.active);
      assert.deepEqual(current.stagingLoads("a", 1, "left"), after.active);
      assert.deepEqual(stale(one, "b"), refused);
      stale(untouched, "b");
    });

    test("distinguishes no change, a refused add, an unrelated edit and a released pin", () => {
      using compiler = new AutoMovieCompiler();
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(compiler.replace([cargo, stage, film]).success);
      assert.ok(fresh.replace(structuredClone([cargo, stage, film])).success);
      const live = prepare(compiler.film);
      const control = prepare(fresh.film);
      const pin = compiler.pin();
      const saved = prepare(pin.film);
      const releasedReader = prepare(pin.film);
      const unchanged = compiler.update(structuredClone(stage));
      assert.ok(unchanged.success && !unchanged.value);
      assert.deepEqual(fresh.update(stage), unchanged);
      const duplicate = compiler.add(stage);
      assert.ok(!duplicate.success && duplicate.value === false);
      assert.deepEqual(fresh.add(stage), duplicate);
      const active = live.stagingLoads("a", 1, "left");
      assert.ok(active.success);
      assert.deepEqual(control.stagingLoads("a", 1, "left"), active);
      assert.deepEqual(saved.stagingLoads("b", 1, "left"), active);
      const added = compiler.add(ball);
      assert.ok(added.success && added.value);
      stale(live, "b");
      stale(saved, "a");
      const direct = pin.staging.loads({ staging: stage.id, second: 1, side: "left" });
      assert.ok(direct.success);
      assert.deepEqual(direct.value, active.value);
      const pinnedAgain = prepare(pin.film);
      const inactive = pinnedAgain.stagingLoads("a", 1, "right");
      assert.ok(inactive.success);
      assert.deepEqual(inactive.value, [null, null]);
      pin.release();
      stale(pinnedAgain, "b");
      stale(releasedReader, "a");
      assert.deepEqual(pinnedAgain.stagingLoads("a", 1, "left"), active);
      assert.deepEqual(saved.stagingLoads("b", 1, "left"), active);
      assert.deepEqual(live.stagingLoads("a", 1, "left"), active);
    });

    test("a refused replacement that records new admission findings changes the generation", () => {
      using compiler = new AutoMovieCompiler();
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(compiler.replace([cargo, stage, film]).success);
      assert.ok(fresh.replace(structuredClone([cargo, stage, film])).success);
      const reader = prepare(compiler.film);
      const control = prepare(fresh.film);
      const invalid = { ...stage, extra: Symbol("invalid") };
      const refused = compiler.update(invalid);
      assert.ok(!refused.success && refused.value === true);
      assert.deepEqual(fresh.update(invalid), refused);
      const result = stale(reader, "a");
      assert.deepEqual(stale(control, "a"), result);
      assert.equal(compiler.update(stage).value, true);
      assert.deepEqual(stale(reader, "a"), result);
      stale(reader, "b");
      assert.ok(prepare(compiler.film).stagingLoads("a", 1, "left").success);
    });

    test("closing before an active sample keeps only the plays opened on the inactive side", () => {
      const before = reference(stage, false);
      const work: string[] = [];
      using compiler = new AutoMovieCompiler({
        capacity: 1,
        observe({ type, name }) {
          if (name === "stagingCompilation.loadReader") work.push(type);
        },
      });
      assert.ok(compiler.replace([cargo, stage, film]).success);
      const live = prepare(compiler.film);
      const pin = compiler.pin();
      const saved = prepare(pin.film);
      const unopened = prepare(compiler.film);
      assert.equal(work.length, 0);
      assert.deepEqual(live.stagingLoads("a", 1, "right"), before.inactive);
      assert.deepEqual(saved.stagingLoads("b", 1, "right"), before.inactive);
      assert.ok(work.includes("execute"));
      work.length = 0;
      compiler.close();
      assert.deepEqual(live.stagingLoads("a", 1, "left"), before.active);
      assert.deepEqual(saved.stagingLoads("b", 1, "left"), before.active);
      stale(live, "b");
      stale(saved, "a");
      stale(unopened, "a");
      assert.equal(work.length, 0);
      pin.release();
    });

    test("a host closing an entry during the revision lookup prevents the first load", () => {
      let closeView: (() => void) | undefined;
      using compiler = new AutoMovieCompiler({
        identity: () => {
          const close = closeView;
          closeView = undefined;
          close?.();
          return {
            compilerDigest: "bundle", productionDigest: "one", runtime: "node", platform: "win32", architecture: "x64",
          };
        },
      });
      assert.ok(compiler.replace([cargo, stage, film]).success);
      const view = compiler.open("");
      const reader = prepare(view.film);
      closeView = () => view.close();
      const result = stale(reader, "a");
      assert.match(result.errors[0]!.causes![0]!.reason, /closed or released/u);
      assert.ok(prepare(compiler.film).stagingLoads("a", 1, "left").success);
    });

    test("a host production replacement invalidates only unopened plays", () => {
      let productionDigest = "one";
      using compiler = new AutoMovieCompiler({
        identity: () => ({
          compilerDigest: "bundle", productionDigest, runtime: "node", platform: "win32", architecture: "x64",
        }),
      });
      assert.ok(compiler.replace([cargo, stage, film]).success);
      const reader = prepare(compiler.film);
      const active = reader.stagingLoads("a", 1, "left");
      assert.ok(active.success);
      productionDigest = "two";
      const refusal = stale(reader, "b");
      productionDigest = "one";
      assert.deepEqual(prepare(compiler.film).stagingLoads("a", 1, "left"), active);
      assert.deepEqual(stale(reader, "b"), refusal);
      assert.deepEqual(reader.stagingLoads("a", 1, "left"), active);
    });

    test("a production-only change keeps live views, pins and prepared readers consistent with fresh reads", () => {
      let productionDigest = "one";
      const identity = () => ({
        compilerDigest: "bundle", productionDigest,
        runtime: "node", platform: "win32", architecture: "x64",
      });
      using compiler = new AutoMovieCompiler({ identity });
      using fresh = new AutoMovieCompiler({
        identity: () => ({
          compilerDigest: "bundle", productionDigest: "two",
          runtime: "node", platform: "win32", architecture: "x64",
        }),
      });
      assert.ok(compiler.replace([cargo, stage, film]).success);
      assert.ok(fresh.replace(structuredClone([cargo, stage, film])).success);
      const pin = compiler.pin();
      try {
        const live = prepare(compiler.film);
        const pinned = prepare(pin.film);
        const unopened = prepare(compiler.film);
        const before = reference(stage, false);
        assert.deepEqual(live.stagingLoads("a", 1, "left"), before.active);
        assert.deepEqual(pinned.stagingLoads("b", 1, "left"), before.active);
        const pinRead = pin.staging.loads({ staging: stage.id, second: 1, side: "left" });
        assert.ok(pinRead.success);
        productionDigest = "two";
        const freshRead = prepare(fresh.film).stagingLoads("a", 1, "left");
        assert.ok(freshRead.success);
        const liveRead = prepare(compiler.film).stagingLoads("a", 1, "left");
        assert.deepEqual(liveRead, freshRead);
        const findingsOf = (result: {
          readonly success: boolean;
          readonly errors?: readonly unknown[];
          readonly warnings?: readonly unknown[];
        }): { readonly errors?: readonly unknown[]; readonly warnings?: readonly unknown[] } => ({
          ...(result.success ? {} : { errors: result.errors }),
          ...(result.warnings !== undefined && { warnings: result.warnings }),
        });
        assert.deepEqual(findingsOf(liveRead), findingsOf(freshRead));
        assert.deepEqual(pin.staging.loads({ staging: stage.id, second: 1, side: "left" }), pinRead);
        assert.deepEqual(pinned.stagingLoads("b", 1, "left"), before.active);
        stale(pinned, "a");
        assert.deepEqual(live.stagingLoads("a", 1, "left"), before.active);
        const refusal = stale(unopened, "b");
        assert.deepEqual(stale(unopened, "b"), refusal);
      } finally {
        pin.release();
      }
    });

    test("a host replacement during a pinned first preparation cannot publish the old answer", () => {
      let productionDigest = "one";
      using compiler = new AutoMovieCompiler({
        identity: () => ({
          compilerDigest: "bundle", productionDigest, runtime: "node", platform: "win32", architecture: "x64",
        }),
        observe({ type, name }) {
          if (type === "execute" && name === "stagingCompilation.loadReader") productionDigest = "two";
        },
      });
      assert.ok(compiler.replace([cargo, stage, film]).success);
      const pin = compiler.pin();
      try {
        const reader = prepare(pin.film);
        assert.equal(productionDigest, "one");
        const result = stale(reader, "a");
        assert.equal(productionDigest, "two");
        assert.deepEqual(stale(reader, "a"), result);
        assert.ok(pin.staging.loads({ staging: stage.id, second: 1, side: "left" }).success);
      } finally {
        pin.release();
      }
    });
  });

  test("a load reader and a pin keep the old mass after an edit and an eviction, while live loads follow it", (): void => {
    // Nothing is held between two requests, so each one begins from the declarations.
    const compiler = new AutoMovieCompiler({ capacity: 1 });
    try {
      const stage = carryStaging("carry-stage", "above-rig");
      const request = { staging: stage.id };
      const sides = ["left", "right"] as const;
      const weighs = (load: IAutoMovieStagedLoad | null | undefined, mass: number, label: string): void => {
        assert.ok(load?.type === "loaded", label);
        assert.ok(Math.abs(load.force.y - mass * 9.81) < 0.02, `${label}: ${load.force.y} N`);
        assert.ok(Math.abs(load.point.y - 1) < 0.001, `${label}: ${load.point.y} m`);
      };
      assert.ok(compiler.replace([blockRig("above-rig", 0.1, 2), stage]).success);
      const reader = compiler.staging.prepareLoads(request);
      assert.ok(reader.success);
      const pin = compiler.pin();
      const old = sides.map((side) => reader.value.read({ second: 1, side }));
      const pinned = pin.staging.loads({ ...request, second: 1, side: "right" });
      assert.ok(pinned.success);
      old.forEach(([load], index) => weighs(load, 2, `before the edit, ${sides[index]}`));

      assert.ok(compiler.replace([blockRig("above-rig", 0.1, 20), stage]).success);
      for (const side of sides) {
        const live = compiler.staging.loads({ ...request, second: 1, side });
        assert.ok(live.success);
        weighs(live.value[0], 20, `after the edit, ${side}`);
      }
      const kept = (): void => assert.deepEqual(sides.map((side) => reader.value.read({ second: 1, side })), old);
      kept();
      assert.deepEqual(pin.staging.loads({ ...request, second: 1, side: "right" }), pinned);

      pin.release();
      const stale = pin.staging.loads({ ...request, second: 1, side: "right" });
      assert.ok(!stale.success);
      assert.equal(stale.errors[0]?.kind, "stale");
      kept();
      compiler.close();
      kept();
    } finally {
      compiler.close();
    }
  });

  test("a compiled motion names its instants and its events in the order of time", (): void => {
    const stage = carryStaging("carry-stage", "above-rig");
    const { value } = askNew([blockRig("above-rig", 0.1, 2), stage], (compiler) => compiler.staging.compile({ staging: stage.id }));
    assert.ok(value);
    const { interval, instants, events } = value.motion;
    assert.deepEqual(interval, { start: 0, end: 2 });
    assert.deepEqual(instants.map(({ statement, second }) => [statement.path, statement.passes, second]), [
      [["start"], [], 0], [["mid"], [], 1], [["stop"], [], 2],
    ]);
    const seconds = events.map(({ second }) => second);
    assert.deepEqual(seconds, [...seconds].sort((one, two) => one - two));
    assert.ok(seconds.every((second) => second >= interval.start && second <= interval.end));
    const begin = events.find(({ kind, statement }) => kind === "begin" && statement.path.join("/") === "stands");
    assert.ok(begin);
    assert.deepEqual([begin.statement.passes, begin.second, begin.relation, [...begin.bodies]], [[], 0, 0, [0, 1]]);
  });
});

describe("What a staging wants to have reported", (): void => {
  const at = (id: string): { readonly type: "instant"; readonly id: string } => ({ type: "instant", id });
  const hinged: IAutoMovieRig = {
    type: "rig",
    id: "hinged-report",
    materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: [
      { id: "base", mass: null, solids: [] },
      {
        id: "arm",
        mass: { mass: 2, centre: { x: 0.3, y: 0, z: 0 }, moments: { x: 0.01, y: 0.05, z: 0.05 }, products: { x: 0, y: 0, z: 0 } },
        solids: [{ kind: "box", id: "bar", material: "steel", halfExtents: { x: 0.3, y: 0.04, z: 0.04 }, transform: { position: { x: 0.3, y: 0, z: 0 }, rotation: still } }],
      },
    ],
    joints: [{
      id: "hinge",
      parent: "base",
      child: "arm",
      frame: origin,
      motion: {
        type: "axes",
        axes: [{ id: "lift", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
      },
    }],
  };
  const lifts = (report?: IAutoMovieStaging["report"]): IAutoMovieStaging => ({
    type: "staging",
    id: "lifts",
    ...(report === undefined ? {} : { report }),
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: at("stop"),
    bodies: [{ id: "arm", rig: hinged, fixed: true, start: { in: { type: "world" }, place: origin } }],
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "mid", at: { type: "second", second: 1 } },
      { type: "instant", id: "stop", at: { type: "second", second: 2 } },
      {
        type: "base",
        id: "flat",
        body: "arm",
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
          measure: { type: "coordinate", coordinate: { body: "arm", of: "hinge", axis: "lift" } },
          within: { least: 40, most: 40 },
        },
      },
    ],
  });
  const wished = lifts(["corrections", "comfort"]);

  test("is answered from the movement that is there, as a new session answers it", (): void => {
    const executed: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    const count = (part: string): number => executed.filter((name) => name === `stagingCompilation.${part}`).length;
    try {
      assert.ok(compiler.replace([lifts()]).success);
      const plain = compiler.staging.compile({ staging: "lifts" });
      assert.ok(plain.success);
      assert.deepEqual(plain.value.report.asked, []);
      assert.equal(plain.value.report.corrections, null);
      assert.equal(plain.value.report.comfort, null);

      executed.splice(0);
      assert.ok(compiler.update(wished).success);
      const asked = compiler.staging.compile({ staging: "lifts" });
      assert.ok(asked.success);
      assert.deepEqual(asked.value.report.asked, ["corrections", "comfort"]);
      // The goal lifts the arm off its flat base, so something was corrected.
      assert.ok(asked.value.report.corrections !== null && asked.value.report.corrections.length > 0);
      assert.ok(asked.value.report.comfort !== null);
      assert.deepEqual(asked, askNew([wished], (fresh) => fresh.staging.compile({ staging: "lifts" })));
      assert.equal(asked.value.motion.digest, plain.value.motion.digest);
      assert.deepEqual(["played", "pose", "approach", "motion", "report"].map(count), [0, 0, 0, 0, 1]);

      assert.ok(compiler.update(lifts()).success);
      assert.deepEqual(compiler.staging.compile({ staging: "lifts" }), plain);
      assert.equal(count("played"), 0);
    } finally {
      compiler.close();
    }
  });

  test("is named in an untested and an inline compilation, and leaves an older pin as it was", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.replace([lifts()]).success);
      const pin = compiler.pin();
      assert.ok(compiler.update(wished).success);
      const untested = compiler.staging.compile({ staging: "lifts", demand: { report: false } });
      const inline = compiler.staging.compile({ staging: wished });
      const pinned = pin.staging.compile({ staging: "lifts" });
      pin.release();
      assert.ok(untested.success && inline.success && pinned.success);
      assert.deepEqual(untested.value.report.asked, ["corrections", "comfort"]);
      assert.deepEqual(inline.value.report.asked, ["corrections", "comfort"]);
      assert.ok(inline.value.report.corrections !== null);
      assert.deepEqual(pinned.value.report.asked, []);
    } finally {
      compiler.close();
    }
  });

  test("is stored with the compilation, which is built again when the wish changes", async (): Promise<void> => {
    const compiler = new AutoMovieCompiler({
      identity: () => ({ productionDigest: "p", compilerDigest: "c", runtime: "r", platform: "p", architecture: "a" }),
    });
    const storage = createStorage();
    try {
      const kept: unknown[] = [];
      for (const stage of [wished, wished, lifts()]) {
        assert.ok(compiler.replace([stage]).success);
        const one = await compiler.staging.keep({ staging: "lifts" }, storage);
        assert.ok(one.success);
        kept.push([one.value.type, one.value.compilation.report.asked]);
      }
      assert.deepEqual(kept, [
        ["rebuilt", ["corrections", "comfort"]], ["restored", ["corrections", "comfort"]], ["rebuilt", []],
      ]);
    } finally {
      compiler.close();
    }
  });

  describe("Timed environment layouts", () => {
    test("checks root limits across staged door intervals", () => {
      using compiler = new AutoMovieCompiler();
      const door = saloonModel();
      const check = (limit: number, angle: number, missing = false) => {
        const hall: IAutoMovieEnvironmentDeclaration = {
          type: "environment", id: "hall", entries: [],
          controlLimits: [{
            id: "airlock", maxActive: limit,
            members: ["a", missing ? "absent" : "b"].map((name) => ({
              thing: [name], control: "left", active: [10, 90],
            })),
          }],
          space: {
            type: "space", id: "doors",
            places: ["a", "b"].map((name, index) => ({
              name, frame: { xyz: [index * 3, 0, 0], xyzw: [0, 0, 0, 1] },
              use: { part: { type: "reference", target: "part-model", id: door.id } },
            })),
          },
        };
        const scene: IAutoMovieStaging = {
          type: "staging", id: "doors",
          gravity: { x: 0, y: -9.81, z: 0 },
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, clearance: null,
          end: { type: "instant", id: "end" },
          bodies: [
            {
              id: "room", rig: { type: "reference", target: "environment", id: "hall" }, fixed: true,
              start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
            },
            ...["a", "b"].map((id, index): IAutoMovieStaging["bodies"][number] => ({
              id, fixed: true, rig: { type: "reference", target: "part-model", id: door.id },
              start: { in: { type: "world" }, place: { position: { x: 3 * index, y: 0, z: 0 }, rotation: still } },
              replaces: { path: [id], iterations: [] },
            })),
          ],
          statements: [
            { type: "instant", id: "begin", at: { type: "second", second: 0 } },
            { type: "instant", id: "end", at: { type: "second", second: 5 } },
            ...["a", "b"].map((body, index): IAutoMovieStaging["statements"][number] => ({
              type: "keys", id: "open-" + body, body, pace: { type: "keyed" },
              keys: ["begin", "end"].map((id) => ({
                at: { type: "instant", id }, values: [{ of: "left", value: index ? angle : 90, rate: 0 }],
              })),
            })),
          ],
        };
        assert.ok(compiler.replace([door, hall, scene]).success);
        const played = compiler.staging.motion({ staging: scene.id });
        assert.ok(played.value, JSON.stringify(played.success ? [] : played.errors));
        const faults = played.success ? [] : played.errors;
        const expected = missing ? ["reference"] : limit === 1 && angle === 90 ? ["conflict"] : [];
        assert.deepEqual(faults.map((error) => error.kind), expected, JSON.stringify(faults));
        if (faults.length) assert.ok(faults[0]!.reason.includes("airlock"));
        return faults;
      };
      check(2, 90);
      check(1, 0);
      const first = check(1, 90);
      check(1, 90, true);
      check(2, 90);
      assert.deepEqual(check(1, 90), first);
    });

    const finish = { color: "#8899aa" };
    const marketDecl = (
      choices: Readonly<Record<string, string>> = { stall: "open", weather: "dry" },
    ): IAutoMovieEnvironmentDeclaration => ({
      type: "environment",
      id: "market",
      axes: {
        stall: ["open", "wrecked"],
        weather: ["dry", "rain"],
      },
      choices,
      entries: [
        {
          type: "place",
          id: "lamp",
          place: { offset: { x: 5, y: 0, z: 0 } },
          content: {
            type: "mass",
            height: 3,
            finish,
            outline: { type: "rectangle", x: -0.2, z: -0.2, width: 0.4, depth: 0.4 },
          },
        },
        {
          type: "place",
          id: "stall_open",
          when: { axis: "stall", option: "open" },
          place: { offset: { x: 0, y: 0, z: 0 } },
          content: {
            type: "mass",
            height: 2,
            finish,
            outline: { type: "rectangle", x: -1, z: -1, width: 2, depth: 2 },
          },
        },
        {
          type: "place",
          id: "bench",
          when: { axis: "stall", option: "open" },
          place: { offset: { x: -3, y: 0, z: 0 } },
          content: {
            type: "mass",
            height: 0.5,
            finish,
            outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 },
          },
        },
        {
          type: "place",
          id: "stall_rubble",
          when: { axis: "stall", option: "wrecked" },
          place: { offset: { x: 0, y: 0, z: 0 } },
          content: {
            type: "mass",
            height: 0.4,
            finish: { color: "#664433" },
            outline: { type: "rectangle", x: -1, z: -1, width: 2, depth: 2 },
          },
        },
        {
          type: "place",
          id: "puddle",
          when: { axis: "weather", option: "rain" },
          place: { offset: { x: 2, y: 0, z: 2 } },
          content: {
            type: "mass",
            height: 0.05,
            finish: { color: "#224466" },
            outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 },
          },
        },
      ],
    });
    const stallDecl: IAutoMovieEnvironmentDeclaration = {
      type: "environment",
      id: "stall-unit",
      axes: { stall: ["open", "wrecked"] },
      choices: { stall: "open" },
      entries: [
        {
          type: "place",
          id: "canopy",
          when: { axis: "stall", option: "open" },
          place: { offset: { x: 0, y: 0, z: 0 } },
          content: {
            type: "mass",
            height: 2,
            finish,
            outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 },
          },
        },
        {
          type: "place",
          id: "frame",
          place: { offset: { x: 2, y: 0, z: 0 } },
          content: {
            type: "mass",
            height: 1,
            finish,
            outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 },
          },
        },
      ],
    };

    const makeMarketStaging = (
      id: string,
      crashSecond: number,
      extraStatements: IAutoMovieStaging["statements"] = [],
      extraBodies: IAutoMovieStaging["bodies"] = [],
    ): IAutoMovieStaging => ({
      type: "staging",
      id,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "stop" },
      bodies: [
        {
          id: "market",
          rig: { type: "reference", target: "environment", id: "market" },
          fixed: true,
          start: { in: { type: "world" }, place: origin },
        },
        ...extraBodies,
      ],
      statements: [
        { type: "instant", id: "crash", at: { type: "second", second: crashSecond } },
        { type: "instant", id: "restore", at: { type: "second", second: crashSecond + 1 } },
        { type: "instant", id: "stop", at: { type: "second", second: crashSecond + 2 } },
        ...extraStatements,
      ],
    });

    const makeShot = (
      shotId: string,
      stagingId: string,
      envId: string,
      endSec: number,
    ): IAutoMovieShot => ({
      type: "shot",
      id: shotId,
      name: null,
      scene: {
        type: "scene",
        id: `scene-${shotId}`,
        name: null,
        staging: { type: "reference", target: "staging", id: stagingId },
        environment: { type: "reference", target: "environment", id: envId },
      },
      source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: endSec } },
      subjects: [],
      placement: {
        type: "fixed",
        frame: { position: { x: 0, y: 2, z: 8 }, rotation: still },
      },
      solve: { type: "track" },
      lens: { focalLength: 35, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
      focus: { type: "distance", metres: 8 },
      exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      clearance: { type: "refuse", radius: 0.1 },
      lightSet: null,
    });

    const switchAt = (to: string, at: string = "crash"): IAutoMovieStagingChangeSet => ({
      type: "set", id: "switch", occurrence: ["market"], axis: "stall", to, at: { type: "instant", id: at },
    });

    test("identifies a later layout change in the motion, report, archive and film", () => {
      using compiler = new AutoMovieCompiler();
      const sequence: IAutoMovieSequence = {
        type: "sequence", id: "edit", name: null, rate: { numerator: 24, denominator: 1 },
        entries: [{ type: "play", id: "play", shot: makeShot("market-view", "layout", "market", 3),
          playbackRate: 1, trim: null, transition: null }],
      };
      const run = (option: string) => {
        const stage = makeMarketStaging("layout", 1, [switchAt(option)]);
        assert.ok(compiler.replace([stage, marketDecl(), sequence]).success);
        const ask = { staging: stage.id };
        const compiled = compiler.staging.compile(ask);
        assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
        const { motion, report } = compiled.value;
        assert.equal(report.motion, motion.digest);
        assert.equal(compiler.staging.motion(ask).value?.digest, motion.digest);
        assert.equal(compiler.staging.report(ask).value?.motion, motion.digest);
        assert.equal(motion.environmentStates?.at(-1)?.choices['["market"]']!.stall, option);
        const stored = AutoMovieCompilerMotionStoring.store({ compilation: compiled.value, identity: "layout" });
        assert.ok(stored.success);
        const restored = AutoMovieCompilerMotionLoading.load({ bytes: stored.value, identity: "layout" });
        assert.ok(restored.success);
        assert.deepEqual(restored.value.motion.environmentStates, motion.environmentStates);
        assert.equal(restored.value.report.motion, motion.digest);
        const film = compiler.film.prepare(sequence.id);
        assert.ok(film.success);
        const schedule = compiler.film.schedule(film.value);
        assert.ok(schedule.success);
        const frame = (side: "left" | "right") => {
          const read = film.value.present(1, side);
          assert.ok(read.success && read.value.picture.type === "play");
          return read.value.picture.view.environment!.placements.map((p) => p.path[0]);
        };
        return {
          curves: motion.curves, digest: motion.digest, bytes: stored.value,
          before: frame("left"), after: frame("right"), dependencies: schedule.value.frameDependencies,
          findings: compiled.warnings,
        };
      };
      const original = run("open");
      const changed = run("wrecked");
      assert.deepEqual(changed.curves, original.curves);
      assert.deepEqual(changed.before, original.before);
      assert.ok(original.after.includes("stall_open") && changed.after.includes("stall_rubble"));
      assert.notEqual(changed.digest, original.digest);
      assert.notDeepEqual(changed.bytes, original.bytes);
      assert.notDeepEqual(changed.dependencies, original.dependencies);
      assert.deepEqual(run("open"), original);
    });

    test("retains a solved slab pickup across edits, undo and compiler close", () => {
      const environment: IAutoMovieEnvironmentDeclaration = {
        type: "environment", id: "market", entries: [{
          type: "place", id: "hall", content: {
            type: "building", wallThickness: 0.2, slabThickness: 0.2, finish,
            levels: [{
              id: "ground", height: 3,
              rooms: [{ id: "room", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } }],
              floor: { releases: [{
                id: "panel", densityKgPerM3: 2000,
                outline: [{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 2 }, { x: 1, y: 2 }],
              }] },
            }],
          },
        }],
      };
      const sequence: IAutoMovieSequence = {
        type: "sequence", id: "edit", name: null, rate: { numerator: 24, denominator: 1 },
        entries: [{ type: "play", id: "play", shot: makeShot("lift", "pickup", "market", 3),
          playbackRate: 1, trim: null, transition: null }],
      };
      const prepare = () => {
        using compiler = new AutoMovieCompiler({ capacity: 0 });
        assert.ok(compiler.add(environment).success);
        const rest = compiler.environment.compile("market").value!;
        const piece = rest.placements.find((p) => p.release)!;
        assert.equal(piece.release!.massKg, 800);
        const run = (second: number) => {
          const staging = makeMarketStaging("pickup", second, [], [{
            id: "piece", fixed: true, start: { in: { type: "world" }, place: piece.frame },
            rig: { type: "rig", id: "lifted", links: [{ id: "panel", mass: null, solids: [] }] },
            replaces: { path: piece.path, iterations: piece.iterations, from: { type: "instant", id: "crash" } },
          }]);
          assert.ok(compiler.replace([environment, staging, sequence]).success);
          const film = compiler.film.prepare(sequence.id);
          assert.ok(film.success, JSON.stringify(film.success ? [] : film.errors));
          return film.value;
        };
        return { id: piece.id, readers: [run(1), run(1.5), run(1)] };
      };
      const { id, readers } = prepare();
      for (const [i, reader] of readers.entries()) {
        const cut = i === 1 ? 1.5 : 1;
        for (const [time, side, lifted] of [
          [cut, "right", true], [cut, "left", false], [1.25, "right", i !== 1], [cut, "right", true],
        ] as const) {
          const sample = reader.present(time, side);
          assert.ok(sample.success && sample.value.picture.type === "play");
          const { staged, draws, environment: snapshot } = sample.value.picture.view;
          assert.equal(staged.motion.bodies[1]!.rig.rig.links[0]!.mass?.mass, 800);
          assert.equal(staged.sample.bodies[1]!.type, lifted ? "present" : "absent");
          assert.equal(snapshot!.placements.some((p) => p.id === id), !lifted);
          assert.equal(draws.filter((draw) => draw.placement === id).length, lifted ? 0 : 1);
          assert.ok(!sample.warnings?.some((finding) => finding.kind === "stale"));
        }
      }
    });

    test("seeks an animated placement and a wall pickup after editing and closing the owner", () => {
      const door = saloonModel();
      const environment: IAutoMovieEnvironmentDeclaration = {
        type: "environment", id: "market",
        space: {
          type: "space", id: "yard",
          places: [{
            name: "gate", frame: { xyz: [12, 0, 0], xyzw: [0, 0, 0, 1] },
            use: { part: { type: "reference", target: "part-model", id: door.id } },
          }],
        },
        entries: [{
          type: "place", id: "hall", content: {
            type: "building", wallThickness: 0.2, slabThickness: 0.1, finish,
            levels: [{
              id: "ground", height: 3, rooms: [
                { id: "a", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } },
                { id: "b", outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 } },
              ],
              walls: [{ from: "a", to: "b", releases: [{
                id: "panel", densityKgPerM3: 1000,
                outline: [{ x: 1, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 2 }, { x: 1, y: 2 }],
              }] }],
            }],
          },
        }, ...[2, 6].map((x) => ({
          type: "place", id: "mark" + x, content: {
            type: "mass", height: 1, finish,
            outline: { type: "rectangle", x, z: 2, width: 0.1, depth: 0.1 },
          },
        } as const))],
        sights: [{ id: "across", from: ["mark2"], to: ["mark6"], bound: "at-least", share: 0 }],
      };
      const sequence: IAutoMovieSequence = {
        type: "sequence", id: "edit", name: null, rate: { numerator: 24, denominator: 1 },
        entries: [{ type: "play", id: "play", shot: {
          ...makeShot("lift", "pickup", "market", 3),
          events: [{
            id: "gate-cue", kind: "reveal", subjects: ["gate"], at: { type: "second", seconds: 2.25 },
            sound: { source: { type: "graph", seconds: 0.1, node: { type: "oscillator", hz: 440 } } },
          }],
        },
          playbackRate: 1, trim: null, transition: null }],
      };
      const stages = new Map<number, IAutoMovieStaging>();
      const work: string[] = [];
      const retained = (() => {
        using compiler = new AutoMovieCompiler({
          capacity: 0,
          observe({ type, name }) { if (type === "execute") work.push(name); },
        });
        const api = compiler.environment;
        assert.ok(compiler.replace([door, environment]).success);
        const rest = api.compile("market").value!;
        const panel = rest.placements.find((item) => item.release)!;
        const gate = rest.placements.find((item) => item.path[0] === "gate")!;
        function run(from: number) {
          const stage = makeMarketStaging("pickup", from, [
            { type: "instant", id: "start", at: { type: "second", second: 0 } },
            { type: "keys", id: "swing", body: "gate", pace: { type: "keyed" },
              keys: ["start", "stop"].map((id, i) => ({
                at: { type: "instant", id }, values: [{ of: "left", value: 80 * i, rate: 0 }],
              })) },
          ], [{
            id: "panel", fixed: true, start: { in: { type: "world" }, place: panel.frame },
            rig: { type: "rig", id: "lifted", links: [{ id: "panel", mass: null, solids: [] }] },
            replaces: { path: panel.path, iterations: panel.iterations, from: { type: "instant", id: "crash" } },
          }, {
            id: "gate", fixed: true, start: { in: { type: "world" }, place: gate.frame },
            rig: { type: "reference", target: "part-model", id: door.id },
            replaces: { path: gate.path, iterations: gate.iterations },
          }]);
          stages.set(from, stage);
          assert.ok(compiler.replace([door, environment, stage, sequence]).success);
          const film = compiler.film.prepare(sequence.id);
          assert.ok(film.success, JSON.stringify(film.success ? [] : film.errors));
          return film.value;
        }
        const first = run(1);
        const pin = compiler.pin();
        const pinned = pin.film.prepare(sequence.id);
        assert.ok(pinned.success);
        const edited = run(1.5);
        pin.release();
        const entered = work.length;
        const old = pinned.value.present(1.25, "right");
        assert.ok(old.success && old.value.picture.type === "play");
        assert.equal(old.value.picture.view.draws.some((draw) => draw.placement === panel.id), false);
        assert.equal(work.length, entered);
        const live = edited.present(1.25, "right");
        assert.ok(live.success && live.value.picture.type === "play");
        assert.equal(live.value.picture.view.draws.some((draw) => draw.placement === panel.id), true);
        const readers = [first, edited, run(1), pinned.value];
        assert.ok(compiler.replace([]).success);
        return { api, panel, gate, readers };
      })();
      const { api, panel, gate, readers } = retained;
      const before = work.length;
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.replace([door, environment]).success);
      const rest = fresh.environment.compile("market").value!;
      // Ask for the same two portal pairs even when a retained picture has
      // no connector. Derive their names independently of the sampled edit.
      const released = fresh.environment.pose({ environment: rest, states: [], released: [panel.id] });
      assert.ok(released.success && released.value);
      const through = fresh.environment.routeGraph(released.value);
      assert.ok(through.success && through.value);
      const edges = through.value.links;
      assert.equal(edges.length, 2);
      assert.notEqual(edges[0]!.from, edges[0]!.to);
      assert.deepEqual([edges[0]!.from, edges[0]!.to], [edges[1]!.to, edges[1]!.from]);
      const keys: string[][] = [];
      for (const [i, reader] of readers.entries()) {
        const cut = i === 1 ? 1.5 : 1;
        using reference = new AutoMovieCompiler({ capacity: 0 });
        assert.ok(reference.replace([door, environment, stages.get(cut)!, sequence]).success);
        const prepared = reference.film.prepare(sequence.id);
        assert.ok(prepared.success);
        const transport = AutoMovieFilmOperations.transport();
        const sound = transport.sound(reader);
        assert.ok(sound.success && sound.value.events.length === 1);
        assert.deepEqual(sound, transport.sound(prepared.value));
        const seen: string[] = [];
        for (const [time, side] of [
          [1.25, "right"], [cut, "left"], [cut, "right"], [2.25, "right"], [0.25, "left"], [1.25, "right"],
        ] as const) {
          const open = time > cut || (time === cut && side === "right");
          const sample = reader.present(time, side);
          assert.ok(sample.success && sample.value.picture.type === "play",
            JSON.stringify(sample.success ? [] : sample.errors));
          const { staged, draws, environment: snapshot } = sample.value.picture.view;
          const comparison: ReturnType<IAutoMovieProductionReader["present"]> = prepared.value.present(time, side);
          assert.ok(comparison.success && comparison.value.picture.type === "play");
          const expectedView: IAutoMovieFilmView = comparison.value.picture.view;
          assert.deepEqual(sample.value.picture.view.camera, expectedView.camera);
          assert.deepEqual(staged.sample.bodies, expectedView.staged.sample.bodies);
          assert.deepEqual(draws.map((draw) => draw.placement), expectedView.draws.map((draw) => draw.placement));
          assert.ok(snapshot);
          const moved = staged.sample.bodies[2]!;
          assert.ok(moved.type === "present");
          const expected = fresh.environment.pose({
            environment: rest,
            states: [{ path: gate.path, state: { leftSwing: [moved.values[0]!], rightSwing: [moved.values[1]!] } }],
            released: open ? [panel.id] : [],
          });
          assert.ok(expected.value);
          assert.equal(snapshot.key, expected.value.key);
          assert.equal(staged.sample.bodies[1]!.type, open ? "present" : "absent");
          assert.equal(staged.motion.bodies[1]!.rig.rig.links[0]!.mass?.mass, 800);
          assert.equal(draws.filter((draw) => draw.placement === panel.id).length, open ? 0 : 1);
          const world = api.collisionWorld(snapshot);
          assert.ok(world.success);
          assert.equal(world.value.anchored.filter((shape) => shape.entryId === panel.id).length, open ? 0 : 1);
          assert.deepEqual(world, fresh.environment.collisionWorld(expected.value));
          const graph = api.routeGraph(snapshot);
          assert.ok(graph.success && graph.value && expectedView.environment);
          assert.equal(graph.value.links.length, open ? 2 : 0);
          const cold = reference.environment.routeGraph(expectedView.environment);
          assert.ok(cold.success && cold.value);
          const crossing = AutoMovieCompilerPresentation.prepareCrossingRoute({
            spaces: [{ occurrenceId: "hall", graph: graph.value }], links: [],
          });
          const baseline = AutoMovieCompilerPresentation.prepareCrossingRoute({
            spaces: [{ occurrenceId: "hall", graph: cold.value }], links: [],
          });
          // This route belongs to one posed picture. Keep the entire query
          // on its side of the release, including the closing left limit.
          const start = side === "left" ? time - 0.125 : time;
          for (const edge of edges) {
            const from = "hall/" + edge.from;
            const to = "hall/" + edge.to;
            const request = {
              from, to, interval: { start, end: start + 0.125 }, stepSeconds: 0.0625, state: {},
            };
            const result = crossing.cross(request);
            assert.deepEqual(result, baseline.cross(request));
            assert.equal(result.admitted, open);
            assert.equal(result.verdict, open ? "open" : "refused");
            assert.equal(result.instantsEvaluated, 3);
            assert.deepEqual(result.route, open ? {
              portals: [from, to], connectors: ["hall/" + edge.connectorId], maxLength: edge.length,
            } : null);
            assert.deepEqual(result.refusals, open ? [] : [start, start + 0.0625, start + 0.125].map((atSecond) => ({
              atSecond, linkId: "", kind: "missing-port", measured: null, limit: null,
              message: `No path connects "${from}" to "${to}" at ${atSecond} s.`,
            })));
          }
          assert.equal(api.sights(snapshot).value![0]!.share, open ? 1 : 0);
          seen.push(snapshot.key);
        }
        assert.equal(seen[0], seen.at(-1));
        assert.notEqual(seen[2], seen[3]);
        assert.deepEqual(transport.sound(reader), sound);
        keys.push(seen);
      }
      assert.deepEqual(keys[0], keys[2]);
      assert.deepEqual(keys[0], keys[3]);
      assert.notEqual(keys[0]![0], keys[1]![0]);
      assert.equal(work.length, before);
    });

    test("publishes the moved repeated child and its surviving lamp across pickup, edit and undo", () => {
      const model = (id: string) => ({ type: "reference", target: "part-model", id } as const);
      const frame = (x: number, y = 0) => ({ xyz: [x, y, 0], xyzw: [0, 0, 0, 1] } as const);
      const world = (x: number, y = 0) => ({
        in: { type: "world" }, place: { position: { x, y, z: 0 }, rotation: still },
      } as const);
      const dock = (carrier: string): IAutoMovieEnvironmentDeclaration => ({
        type: "environment", id: "market", entries: [],
        space: {
          type: "space", id: "dock",
          places: [
            { name: "left", frame: frame(-2), use: { part: model("lift") } },
            { name: "right", frame: frame(2), use: { part: model("lift") } },
          ],
          children: [{
            name: "deck", ride: { part: [carrier] },
            repeat: { keys: ["near", "far/end"], relation: { type: "grid", columns: 2, stepX: 4, stepZ: 4 } },
            space: {
              type: "space", id: "bay",
              places: [
                { name: "box", frame: frame(0, 1), use: { part: model("crate") } },
                { name: "lamp", frame: frame(1, 2), use: { part: model("crate") } },
              ],
            },
          }],
        },
      });
      const stage = makeMarketStaging("pickup", 1, [], [
        { id: "left", rig: model("lift"), start: world(-1), fixed: true, replaces: { path: ["left"], iterations: [] } },
        { id: "right", rig: model("lift"), start: world(2), fixed: true, replaces: { path: ["right"], iterations: [] } },
        { id: "cargo", rig: model("crate"), start: world(5, 1), fixed: true,
          replaces: { path: ["deck", "box"], iterations: [1], from: { type: "instant", id: "crash" } } },
      ]);
      const sequence: IAutoMovieSequence = {
        type: "sequence", id: "edit", name: null, rate: { numerator: 24, denominator: 1 },
        entries: [{ type: "play", id: "play", shot: makeShot("lift-shot", "pickup", "market", 3),
          playbackRate: 1, trim: null, transition: null }],
      };
      const { api, readers } = (() => {
        using compiler = new AutoMovieCompiler({ capacity: 0 });
        const api = compiler.environment;
        function compile(carrier: string, width: number) {
          assert.ok(compiler.replace([cubeModel("lift", 1), cubeModel("crate", width), dock(carrier), stage, sequence]).success);
          const rest = api.compile("market").value!;
          const film = compiler.film.prepare(sequence.id);
          assert.ok(film.success, JSON.stringify(film.success ? [] : film.errors));
          assert.equal(film.warnings?.some(({ reason }) => reason.includes("does not have") ||
            reason.includes("missing reference")) ?? false, false);
          return { reader: film.value, rest, width, shift: carrier === "left" ? 1 : 0 };
        }
        const readers = [compile("left", 0.25), compile("right", 0.5), compile("left", 0.25)];
        return { api, readers };
      })();
      const keys: string[][] = [];
      for (const { reader, rest, width, shift } of readers) {
        const seen: string[] = [];
        for (const side of ["right", "left", "right"] as const) {
          const answer = reader.present(1, side);
          assert.ok(answer.success && answer.value.picture.type === "play");
          const { draws, environment, ridingPlacementDeltas } = answer.value.picture.view;
          assert.ok(environment && ridingPlacementDeltas);
          const lamp = environment.placements.find((item) => item.path[1] === "far/end" && item.path[2] === "lamp")!;
          const box = environment.placements.find((item) => item.path[1] === "far/end" && item.path[2] === "box")!;
          const initial = rest.placements.find((item) => item.id === lamp.id)!;
          assert.equal(lamp.frame.position.x, initial.frame.position.x + shift);
          assert.equal(lamp.bounds!.max.x - lamp.bounds!.min.x, width);
          assert.equal(ridingPlacementDeltas[lamp.id]?.position.x ?? 0, shift);
          assert.equal(ridingPlacementDeltas[box.id]?.position.x ?? 0, side === "left" ? shift : 0);
          assert.equal(draws.some((draw) => draw.placement === box.id), side === "left");
          assert.ok(draws.some((draw) => draw.placement === lamp.id));
          assert.equal(api.anchor({ environment, path: lamp.path }).value!.frame.position.x, lamp.frame.position.x);
          const world = api.collisionWorld(environment);
          assert.ok(world.success);
          assert.equal(world.value.anchored.find((shape) => shape.entryId === lamp.id)!.bounds.min.x, lamp.bounds!.min.x);
          assert.ok(api.display(environment).success);
          assert.ok(api.routeGraph(environment).success);
          assert.ok(api.sights(environment).success);
          seen.push(environment.key);
        }
        assert.equal(seen[0], seen[2]);
        keys.push(seen);
      }
      assert.deepEqual(keys[0], keys[2]);
      assert.notDeepEqual(keys[0], keys[1]);
    });

    test("orders nearby solved changes before continuation", () => {
      using compiler = new AutoMovieCompiler();
      const events = [
        { ...switchAt("wrecked", "last"), id: "a" },
        { ...switchAt("rain", "middle"), id: "b", axis: "weather" },
        { ...switchAt("open"), id: "c" },
      ];
      const challenge = (order: readonly number[]) => {
        const stage = makeMarketStaging("near", 1, [
          { type: "instant", id: "middle", at: { type: "second", second: 1.006 } },
          { type: "instant", id: "last", at: { type: "second", second: 1.012 } },
          ...order.map((i) => events[i]!),
        ]);
        assert.ok(compiler.replace([marketDecl({ stall: "wrecked", weather: "dry" }),
          { ...stage, tolerance: { ...stage.tolerance, time: 0.010 } }]).success);
        const result = compiler.staging.motion({ staging: stage.id });
        assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
        const states = result.value.environmentStates!;
        assert.deepEqual(states.map((state) => state.from), [0, 1, 1.006, 1.012]);
        assert.equal(evaluateEnvironmentAxisChanges.sampleState(states, 1.012, "left")!.choices['["market"]']!.stall, "open");
        assert.equal(evaluateEnvironmentAxisChanges.sampleState(states, 1.012, "right")!.choices['["market"]']!.stall, "wrecked");
        const carried = compiler.staging.motion({
          staging: makeMarketStaging("continue", 1), continues: { motion: result.value, second: 1.009 },
        });
        assert.deepEqual(carried.value?.environmentStates?.[0]?.choices['["market"]'], { stall: "open", weather: "rain" });
        return states;
      };
      const first = challenge([0, 1, 2]);
      for (const order of [[0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0], [0, 1, 2]])
        assert.deepEqual(challenge(order), first);
    });

    test("changes one repeated environment occurrence", () => {
      using compiler = new AutoMovieCompiler();
      const stage = makeMarketStaging("market-row", 1, [
        { ...switchAt("wrecked"), occurrence: ["market", "row", "B/2"] },
      ]);
      const member = { type: "space", id: "stall", places: [], layout: { ...marketDecl(), id: "bay" } } as const;
      const check = (keys: string[]) => {
        const environment: IAutoMovieEnvironmentDeclaration = {
          type: "environment", id: "market", entries: [],
          space: { type: "space", id: "root", places: [], children: [{
            name: "row", space: member,
            repeat: {
              keys, relation: { type: "grid", columns: 4, stepX: 20, stepZ: 20 },
              byKey: { "B/2": { space: { ...member, id: "selected" } } },
            },
          }] },
        };
        const registered = compiler.replace([environment, stage]);
        assert.ok(registered.success, JSON.stringify(registered.success ? [] : registered.errors));
        const result = compiler.staging.motion({ staging: stage.id });
        if (!keys.includes("B/2")) {
          assert.ok(!result.success && result.errors.some((row) => row.kind === "reference"));
          return;
        }
        assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
        const choices = result.value.environmentStates?.at(-1)?.choices;
        assert.deepEqual(choices, { '["market","row","B/2"]': { stall: "wrecked", weather: "dry" } });
        return choices;
      };
      const original = check(["A", "B/2"]);
      check(["B/2", "D", "A"]);
      check(["A"]);
      assert.deepEqual(check(["A", "B/2"]), original);
    });

    // A start transform alone leaves the ball in free fall before the switch.
    const heldBefore = (x: number): IAutoMovieStaging["statements"] => [
      { type: "instant", id: "supportStart", at: { type: "second", second: 0 } },
      {
        type: "relation",
        id: "restOnSeat",
        during: { type: "interval", from: { type: "instant", id: "supportStart" }, to: { type: "instant", id: "crash" } },
        a: { type: "body", body: "sitter" },
        b: { type: "offset", from: { type: "world" }, by: { position: { x, y: 0.5, z: 0 }, rotation: still } },
        meet: "frames",
      },
    ];

    test.each([
      ["ground#contact", false],
      ["ground#contact#contact", true],
      ["ground", false],
      ["a%2Fb%25", true],
    ] as const)("timed layout resolves the literal point or link %s", (frame, missing) => {
      const declaration = marketDecl();
      const environment = {
        ...declaration,
        entries: declaration.entries.map((entry) => entry.id === "lamp"
          ? { ...entry, id: "ground#contact" }
          : entry.id === "bench" ? { ...entry, id: "ground" } : entry),
      };
      const bench = declaration.entries.find(({ id }) => id === "bench")!;
      const stage = makeMarketStaging("literal-frame", 1, [
        { type: "instant", id: "begin", at: { type: "second", second: 0 } },
        switchAt("wrecked"),
        {
          type: "relation", id: "active",
          during: { type: "interval", from: { type: "instant", id: "crash" }, to: { type: "instant", id: "stop" } },
          a: { type: "body", body: "sitter" },
          b: { type: "body", body: "market", frame },
          meet: "frames",
        },
      ], [{
        id: "sitter", rig: { type: "reference", target: "rig", id: "ball" },
        start: { in: { type: "world" }, place: { position: { x: -3, y: 0.25, z: 0 }, rotation: still } } },
      ]);
      using compiler = new AutoMovieCompiler();
      assert.ok(compiler.replace([stage, {
        ...environment, entries: [...environment.entries, { ...bench, id: "a/b%" }],
      }, ball]).success);
      const result = compiler.staging.motion({ staging: stage.id });
      assert.ok(result.value);
      const market = result.value.bodies.find(({ id }) => id === "market")!;
      const points = market.rig.rig.sites?.filter(({ surface }) => surface.type === "point");
      for (const name of ["ground#contact", "ground#contact#contact", "a%2Fb%25"])
        assert.ok(points?.some(({ id }) => id === name), name);
      const errors = result.success ? [] : result.errors;
      assert.deepEqual(errors.filter((row) => row.producer === "staging.environmentAxes" && row.kind === "reference")
        .map((row) => [row.value, row.segments]), missing ? [[frame, ["statements", 5, "b", "frame"]]] : []);
      assert.deepEqual(compiler.staging.motion({ staging: stage.id }), result);
    });

    test("timed admission reuses published point names through a literal collision, edit and undo", () => {
      const fallback: string[] = [];
      using retained = new AutoMovieCompiler({
        observe({ name, type }) {
          if (name === "stagingCompilation.legacyPoints") fallback.push(type);
        },
      });
      using rebuild = vi.spyOn(AutoMovieKinematicsRigMaking, "siteNames");
      const control = AutoMovieKinematicsRigMaking.siteNames(["ground"], ["ground", "ground#contact"]);
      assert.equal(control.get("ground"), "ground#contact#contact");
      assert.equal(rebuild.mock.calls.length, 1);
      const calls: number[] = [];
      const declaration = marketDecl();
      const readFrame = (collision: boolean, surface?: "ground" | "patch") => {
        const frame = collision ? "ground#contact#contact" : "ground#contact";
        const environment = {
          ...declaration,
          entries: declaration.entries.map((entry) => entry.id === "bench" ? { ...entry, id: "ground" }
            : collision && entry.id === "lamp" ? { ...entry, id: "ground#contact" } : entry),
        };
        const stage = makeMarketStaging("names", 1, [
          switchAt("wrecked"),
          {
            type: "relation", id: "attached",
            during: { type: "interval", from: { type: "instant", id: "crash" }, to: { type: "instant", id: "stop" } },
            a: { type: "body", body: "sitter" },
            b: { type: "body", body: "market", frame, ...(surface && { surface }) },
            meet: "frames",
          },
        ], [{
          id: "sitter", rig: { type: "reference", target: "rig", id: "ball" },
          start: { in: { type: "world" }, place: { position: { x: -3, y: 0.25, z: 0 }, rotation: still } },
        }]);
        using fresh = new AutoMovieCompiler();
        const compile = (compiler: AutoMovieCompiler) => {
          assert.ok(compiler.replace([stage, environment, ball]).success);
          rebuild.mockClear();
          const result = compiler.staging.motion({ staging: stage.id });
          calls.push(rebuild.mock.calls.length);
          rebuild.mockClear();
          assert.deepEqual(compiler.staging.motion({ staging: stage.id }), result);
          calls.push(rebuild.mock.calls.length);
          assert.ok(!result.success);
          const references = result.errors.filter((error) => error.kind === "reference" && error.value === frame);
          assert.deepEqual(references.map((error) => [error.producer === "staging.environmentAxes", error.segments]),
            [[surface === undefined, ["statements", 4, "b", "frame"]]]);
          return result;
        };
        const actual = compile(retained);
        assert.deepEqual(actual, compile(fresh));
        return actual;
      };
      const first = readFrame(false);
      readFrame(true);
      readFrame(true, "ground");
      readFrame(true, "patch");
      assert.deepEqual(readFrame(false), first);
      assert.deepEqual(calls, Array(20).fill(0));
      assert.deepEqual(fallback, []);
    });

    test.each(["absent", "empty"])("timed admission distinguishes an %s point table and skips surface selectors", (table) => {
      const make = AutoMovieKinematicsRigMaking.environment;
      using legacy = vi.spyOn(AutoMovieKinematicsRigMaking, "environment").mockImplementation((...args) => {
        const { publishedPoints, ...rig } = make(...args);
        assert.equal(publishedPoints?.["ground#contact#contact"], "ground");
        return table === "absent" ? rig : { ...rig, publishedPoints: {} };
      });
      using rebuild = vi.spyOn(AutoMovieKinematicsRigMaking, "siteNames");
      const declaration = marketDecl();
      const environment = {
        ...declaration,
        entries: declaration.entries.map((entry) => entry.id === "bench" ? { ...entry, id: "ground" }
          : entry.id === "lamp" ? { ...entry, id: "ground#contact" } : entry),
      };
      const frame = "ground#contact#contact";
      for (const surface of [undefined, "ground", "patch"] as const) {
        using compiler = new AutoMovieCompiler();
        const stage = makeMarketStaging("legacy-names", 1, [
          switchAt("wrecked"),
          {
            type: "relation", id: "attached",
            during: { type: "interval", from: { type: "instant", id: "crash" }, to: { type: "instant", id: "stop" } },
            a: { type: "body", body: "sitter" },
            b: { type: "body", body: "market", frame, ...(surface && { surface }) },
            meet: "frames",
          },
        ], [{
          id: "sitter", rig: { type: "reference", target: "rig", id: "ball" },
          start: { in: { type: "world" }, place: { position: { x: -3, y: 0.25, z: 0 }, rotation: still } },
        }]);
        assert.ok(compiler.replace([stage, environment, ball]).success);
        rebuild.mockClear();
        const result = compiler.staging.motion({ staging: stage.id });
        if (surface === undefined) {
          assert.ok(result.value);
          assert.equal(evaluateEnvironmentAxisChanges.sampleState(
            result.value.environmentStates!, 1, "right",
          )?.choices['["market"]']?.stall, "wrecked");
        }
        const references = (result.success ? [] : result.errors)
          .filter((error) => error.kind === "reference" && error.value === frame);
        const fallback = table === "absent" && surface === undefined;
        assert.deepEqual(references.map((error) => [error.producer === "staging.environmentAxes", error.segments]),
          surface === undefined && !fallback ? [] : [[fallback, ["statements", 4, "b", "frame"]]]);
        assert.equal(rebuild.mock.calls.length, fallback ? 1 : 0);
        rebuild.mockClear();
        assert.deepEqual(compiler.staging.motion({ staging: stage.id }), result);
        assert.equal(rebuild.mock.calls.length, 0);
      }
      assert.ok(legacy.mock.calls.length > 0);
    });

    test("timed admission shares ordered anchor names and reads the current frame at a cut", () => {
      const index = evaluateEnvironmentAxisChanges.indexAnchors;
      const anchor = (x: number, ...path: [string, ...string[]]) => ({
        path, frame: { position: { x, y: 0, z: 0 }, rotation: still },
      });
      const first = index([anchor(0, "a/b%"), anchor(1, "a", "b%"), anchor(2, "a/b%")]);
      const moved = [anchor(3, "a/b%"), anchor(4, "a", "b%"), anchor(5, "a/b%")];
      const current = index(moved, first);
      assert.equal(current.indices, first.indices);
      assert.deepEqual([...current.indices], [["a%2Fb%25", 2], ["a/b%25", 1]]);
      assert.equal(current.sites[current.indices.get("a%2Fb%25")!]!.frame.position.x, 5);
      assert.equal(first.sites[first.indices.get("a%2Fb%25")!]!.frame.position.x, 2);
      for (const changed of [
        moved.slice(1),
        [moved[1]!, moved[0]!, moved[2]!],
        [moved[0]!, moved[1]!, anchor(5, "a%2Fb%")],
      ]) {
        const next = index(changed, first);
        assert.notEqual(next.indices, first.indices);
        assert.deepEqual(next, index(changed));
      }
    });

    test("timed admission reuses legacy names across clock edits and keys each naming input", () => {
      const make = AutoMovieKinematicsRigMaking.environment;
      // Model older rigs with different links, point membership and anchor names.
      using legacy = vi.spyOn(AutoMovieKinematicsRigMaking, "environment").mockImplementation((...args) => {
        const { publishedPoints: _names, ...rig } = make(...args);
        const x = args[2].find(({ path }) => path[0] === "lamp")?.frame.position.x;
        assert.equal(rig.links.length, 1);
        const root = x === 6 ? "foundation" : "ground";
        return {
          ...rig,
          links: [{ ...rig.links[0]!, id: root }],
          sites: rig.sites!.filter(({ id }) => x !== 7 || id !== "lamp").map((site) => ({
            ...site,
            id: site.id === "lantern" ? "lamp" : site.id,
            surface: x === 8 && site.id === "bench" ? {
              type: "line" as const, closed: false, radius: 0,
              points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }],
            } : site.surface,
            on: { ...site.on, id: root },
          })),
        };
      });
      using rebuild = vi.spyOn(AutoMovieKinematicsRigMaking, "siteNames");
      const names: string[] = [];
      const allocations: string[] = [];
      const compareFresh: (() => void)[] = [];
      let plays = 0;
      using compiler = new AutoMovieCompiler({
        observe({ name, type }) {
          if (name === "stagingCompilation.legacyPoints" && (type === "execute" || type === "reuse"))
            names.push(type);
          if (name === "stagingCompilation.legacyPointAllocation" && (type === "execute" || type === "reuse"))
            allocations.push(type);
          if (name === "stagingCompilation.played" && type === "execute") ++plays;
        },
      });
      const base = marketDecl();
      const ask = (second: number, x: number, renamed = false, id = "legacy-edit") => {
        const environment: IAutoMovieEnvironmentDeclaration = {
          ...base,
          entries: base.entries.map((entry) => entry.type === "place" && entry.id === "lamp"
            ? { ...entry, id: renamed ? "lantern" : "lamp", place: { offset: { x, y: 0, z: 0 } } }
            : entry),
        };
        const stage = makeMarketStaging(id, second, [
          switchAt("wrecked"),
          {
            type: "relation", id: "attached",
            during: { type: "interval", from: { type: "instant", id: "crash" }, to: { type: "instant", id: "stop" } },
            a: { type: "body", body: "sitter" },
            b: { type: "body", body: "market", frame: "bench" },
            meet: "frames",
          },
        ], [{
          id: "sitter", rig: { type: "reference", target: "rig", id: "ball" },
          start: { in: { type: "world" }, place: { position: { x: -3, y: 0.25, z: 0 }, rotation: still } },
        }]);
        assert.ok(compiler.replace([stage, environment, ball]).success);
        const result = compiler.staging.motion({ staging: stage.id });
        compareFresh.push(() => {
          using fresh = new AutoMovieCompiler();
          assert.ok(fresh.replace([stage, environment, ball]).success);
          assert.deepEqual(result, fresh.staging.motion({ staging: stage.id }));
        });
        if (x === 8) assert.ok(result.value);
        else assert.ok(!result.success);
        assert.deepEqual((result.success ? [] : result.errors).filter(({ producer, kind }) =>
          producer === "staging.environmentAxes" && kind === "reference"
        ).map(({ segments, value, reason }) => [segments, value, reason]), x === 8 ? [] : [
          [["statements", 4, "b", "frame"], "bench",
            `Relation "attached" refers to frame "bench" absent from "market" at ${second} s.`],
        ]);
        return result;
      };
      const first = ask(1, 5);
      assert.deepEqual(names, ["execute"]);
      const before = plays;
      assert.deepEqual(compiler.staging.motion({ staging: "legacy-edit" }), first);
      assert.equal(plays, before);
      assert.deepEqual(names, ["execute"]);
      ask(2, 5);
      assert.equal(plays, before + 1);
      assert.deepEqual(names, ["execute", "reuse"]);
      assert.deepEqual(ask(1, 5), first);
      assert.equal(rebuild.mock.calls.length, 1);
      assert.deepEqual(allocations, ["execute"]);
      // The bench still resolves as a frame, but only a point tracks its anchor across the cut.
      ask(2, 8);
      assert.deepEqual(ask(1, 5), first);
      assert.deepEqual(allocations, ["execute", "reuse"]);
      assert.equal(rebuild.mock.calls.length, 1);
      names.length = 0;
      ask(3, 6); // Link only.
      ask(4, 7); // Point set differs from the original.
      ask(5, 5, true); // Published anchor differs from the original.
      ask(6, 5); // Force another play with the original naming inputs.
      assert.deepEqual(names, ["execute", "execute", "execute", "reuse"]);
      assert.deepEqual(allocations, ["execute", "reuse", "execute", "reuse", "execute"]);
      assert.equal(rebuild.mock.calls.length, 3);
      const inputs = rebuild.mock.calls.map(([links, published]) => [[...links], [...published]]);
      const original = inputs[0]![1]!;
      assert.ok(original.includes("lamp"));
      assert.deepEqual(inputs, [
        [["ground"], original],
        [["foundation"], original],
        [["ground"], original.map((id) => id === "lamp" ? "lantern" : id)],
      ]);
      assert.ok(legacy.mock.calls.length >= 4);
      // The second staging shares the current allocation but owns no
      // earlier foundation layout. Retiring the first must release that one.
      names.length = 0;
      for (const second of [1, 2, 3, 4]) ask(second, 5, false, "other");
      assert.deepEqual(names, ["execute", "reuse", "reuse", "reuse"]);
      assert.equal(rebuild.mock.calls.length, 3);
      ask(5, 6, false, "other");
      assert.equal(rebuild.mock.calls.length, 4);
      assert.deepEqual(rebuild.mock.calls[3], rebuild.mock.calls[1]);
      assert.deepEqual(allocations.slice(5), ["reuse", "execute"]);
      // Fresh sessions also invoke the shared spy, so compare after counting retained work.
      for (const compare of compareFresh) compare();
    });

    test("checks a selected relation's frame against the layout on the right of the cut", () => {
      using compiler = new AutoMovieCompiler();
      const check = (frame: string, endsAtCut: boolean, option: string) => {
        const relation = (id: string, target: string): IAutoMovieStaging["statements"][number] => ({
          type: "relation", id,
          during: {
            type: "interval",
            from: { type: "instant", id: endsAtCut ? "begin" : "crash" },
            to: { type: "instant", id: endsAtCut ? "crash" : "stop" },
          },
          a: { type: "body", body: "sitter" },
          b: { type: "body", body: "market", frame: target },
          meet: "frames",
        });
        const stage = makeMarketStaging("cut-frame", 1, [
          { type: "instant", id: "begin", at: { type: "second", second: 0 } },
          switchAt(option),
          { type: "choice", id: "choice", at: { type: "instant", id: "begin" }, groups: [
            { id: "selected", statements: [relation("active", frame)] },
            { id: "unused", statements: [relation("inactive", "bench")] },
          ] },
        ], [{
          id: "sitter", rig: { type: "reference", target: "rig", id: "ball" },
          start: { in: { type: "world" }, place: { position: { x: -3, y: 0.25, z: 0 }, rotation: still } },
        }]);
        assert.ok(compiler.replace([stage, marketDecl(), ball]).success);
        const result = compiler.staging.motion({ staging: stage.id });
        assert.ok(result.value);
        const errors = result.success ? [] : result.errors;
        const invalid = errors.filter((row) => row.producer === "staging.environmentAxes" && row.kind === "reference");
        const states = result.value.environmentStates!;
        const detail = JSON.stringify({ errors, states });
        assert.equal(evaluateEnvironmentAxisChanges.sampleState(states, 1, "right")?.choices['["market"]']?.stall, option, detail);
        const layout = compiler.environment.compile(marketDecl({ stall: option, weather: "dry" }));
        assert.ok(layout.success);
        const sites = compiler.environment.anchors(layout.value);
        assert.ok(sites.success);
        assert.equal(sites.value.some(({ path }) => path.length === 1 && path[0] === frame),
          frame === "lamp" || option === "open");
        assert.deepEqual(invalid.map((row) => [row.value, row.segments]),
          frame === "bench" && !endsAtCut && option === "wrecked"
            ? [["bench", ["statements", 5, "groups", 0, "statements", 0, "b", "frame"]]] : [],
          detail);
        return result;
      };
      const first = check("bench", false, "wrecked");
      check("lamp", false, "wrecked");
      check("bench", true, "wrecked");
      check("bench", false, "open");
      assert.deepEqual(check("bench", false, "wrecked"), first);
    });

    test.each([
      { cut: 1, start: 1.5, offset: false },
      { cut: 1, start: 1, offset: true },
      { cut: 0, start: 0.5, offset: true },
    ])("checks the frame throughout its absence from $cut s for a relation starting at $start s", ({ cut, start, offset }) => {
      using compiler = new AutoMovieCompiler();
      const check = (restored: boolean) => {
        const bench = { type: "body", body: "market", frame: "bench" } as const;
        const stage = makeMarketStaging("later-relation", cut, [
          switchAt("wrecked"),
          { type: "instant", id: "hold", at: { type: "second", second: start } },
          { type: "instant", id: "weatherCut", at: { type: "second", second: cut + 0.25 } },
          { ...switchAt("rain", "weatherCut"), id: "storm", axis: "weather" },
          { ...switchAt("open", "restore"), id: "reopen" },
          {
            type: "relation", id: "rest",
            during: { type: "interval", from: { type: "instant", id: restored ? "restore" : "hold" },
              to: { type: "instant", id: "stop" } },
            a: offset ? { type: "offset", from: bench, by: origin } : bench,
            b: { type: "body", body: "sitter" },
            meet: "frames",
          },
        ], [{
          id: "sitter", rig: { type: "reference", target: "rig", id: "ball" },
          start: { in: { type: "world" }, place: { position: { x: -3, y: 0.25, z: 0 }, rotation: still } },
        }]);
        assert.ok(compiler.replace([stage, marketDecl(), ball]).success);
        const result = compiler.staging.motion({ staging: stage.id });
        assert.ok(result.value);
        const states = result.value.environmentStates!;
        const at = restored ? cut + 1 : start;
        assert.equal(evaluateEnvironmentAxisChanges.sampleState(states, at)?.choices['["market"]']?.stall,
          restored ? "open" : "wrecked");
        const errors = result.success ? [] : result.errors;
        const invalid = errors.filter((row) => row.producer === "staging.environmentAxes" && row.kind === "reference");
        assert.deepEqual(invalid.map((row) => [row.value, row.segments]), restored ? [] : [
          ["bench", ["statements", 8, "a", ...(offset ? ["from"] : []), "frame"]],
        ], JSON.stringify({ states, errors }));
        return result;
      };
      const restored = check(true);
      check(false);
      assert.deepEqual(check(true), restored);
    });

    test("checks the occupied support at a set transition", () => {
      using compiler = new AutoMovieCompiler();
      const check = (position: number, exit: boolean, slide: number, resting = true) => {
        const stage = makeMarketStaging("seat", 1, [
          { type: "instant", id: "begin", at: { type: "second", second: 0 } },
          switchAt("wrecked"),
          ...(resting ? heldBefore(position) : []),
        ], [{
          id: "sitter", rig: { type: "reference", target: "rig", id: "ball" },
          ...(exit && { exists: {
            type: "interval" as const, from: { type: "instant" as const, id: "begin" },
            to: { type: "instant" as const, id: "crash" },
          } }),
          start: { in: { type: "world" }, place: { position: { x: position, y: 0.5, z: 0 }, rotation: still } },
        }]);
        const env: IAutoMovieEnvironmentDeclaration = {
          ...marketDecl(), entries: ["open", "wrecked"].map((option, index) => ({
            type: "place", id: "seat", when: { axis: "stall", option },
            place: { offset: { x: -3 + slide * index, y: 0, z: 0 } },
            content: { type: "mass", height: 0.5, finish: { color: index ? "#554433" : "#aabbcc", roughness: 0.5 },
              outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 } },
          })),
        };
        assert.ok(compiler.replace([env, stage, ball]).success);
        const result = compiler.staging.motion({ staging: stage.id });
        assert.ok(result.value);
        const lost = result.success ? [] : result.errors.filter((row) => row.reason.includes("loses support"));
        const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: result.value });
        const at = (side: "left" | "right") => player.value.read({ second: 1, side }).bodies.map(
          (sample) => sample.type === "present" ? [...sample.frames.slice(0, 7)] : sample.type,
        );
        assert.deepEqual(lost.map((row) => row.segments), resting && position === -3 && !exit && slide === 3 ? [["bodies", 1]] : [],
          JSON.stringify({ left: at("left"), right: at("right"), errors: result.success ? [] : result.errors }));
      };
      check(-3, false, 3);
      check(-3, false, 3, false);
      check(-3, true, 3);
      check(-3, false, 0);
      check(1, false, 3);
      check(-3, false, 3);
    });

    const countBodyReads = (work: { body: string; reads: number }[]) => {
      const prepare = AutoMovieKinematicsMotionPlaying.prepare;
      return vi.spyOn(AutoMovieKinematicsMotionPlaying, "prepare").mockImplementation((input) => {
        const result = prepare(input);
        if (input.bodies?.length !== 1) return result;
        const record = { body: input.motion.bodies[input.bodies[0]!]!.id, reads: 0 };
        work.push(record);
        const reader = result.value;
        return {
          ...result,
          value: {
            ...reader,
            read(request: AutoMovieKinematicsMotionPlaying.IRead) {
              ++record.reads;
              return reader.read(request);
            },
          },
        };
      });
    };

    test.each([4, 8])("reads one parent pose per side for %i bodies at a cut", (count) => {
      const work: { body: string; reads: number }[] = [];
      using _player = countBodyReads(work);
      using compiler = new AutoMovieCompiler();
      const stage = makeMarketStaging("crowd", 1, [switchAt("wrecked")],
        Array.from({ length: count }, (_, x) => ({
          id: `ball-${x}`, rig: { type: "reference", target: "rig", id: "ball" },
          start: { in: { type: "world" }, place: { position: { x, y: 8, z: 0 }, rotation: still } },
        })));
      assert.ok(compiler.replace([marketDecl(), stage, ball]).success);
      const result = compiler.staging.motion({ staging: stage.id });
      assert.ok(result.value);
      assert.deepEqual(result.value.environmentStates?.at(-1)?.choices, {
        '["market"]': { stall: "wrecked", weather: "dry" },
      });
      const first = work.map((entry) => ({ ...entry }));
      assert.deepEqual(compiler.staging.motion({ staging: stage.id }), result);
      assert.deepEqual(work, first);
      const parents = work.filter((entry) => entry.body === "market");
      assert.ok(parents.length <= 1 && (parents[0]?.reads ?? 0) <= 2, JSON.stringify(work));
      assert.ok(work.length <= count + 1 && work.every((entry) => entry.reads <= 2));
      using fresh = new AutoMovieCompiler();
      assert.ok(fresh.replace([marketDecl(), stage, ball]).success);
      work.length = 0;
      assert.deepEqual(fresh.staging.motion({ staging: stage.id }), result);
      assert.deepEqual(work, first);
    });

    test.each([0, 8])("checks the selected nested route in the market frame at offset %i", (offset) => {
      using compiler = new AutoMovieCompiler();
      const work: { body: string; reads: number }[] = [];
      using _player = countBodyReads(work);
      const check = (z: number) => {
        const path = (name: string, depth: number): IAutoMovieStaging["statements"][number] => ({
          type: "path", id: name,
          during: { type: "interval", from: { type: "instant", id: "begin" }, to: { type: "instant", id: "stop" } },
          course: {
            type: "points", frame: { type: "body", body: "walker" }, in: { type: "world" },
            points: [0, 4].map((x) => ({ place: { x: x + offset, y: 0.02, z: depth } })),
            attitude: { type: "free" },
          },
          pace: { type: "even", ramp: 0.1 },
        });
        const scene = makeMarketStaging("nested-walk", 0.5, [
          { type: "instant", id: "begin", at: { type: "second", second: 0 } },
          { ...switchAt("rain"), axis: "weather" },
          { type: "choice", id: "choose", at: { type: "instant", id: "begin" }, groups: [
            { id: "first", statements: [path("active", z)] },
            { id: "second", statements: [path("inactive", 2)] },
          ] },
        ], [{
          id: "walker", rig: { type: "reference", target: "rig", id: "ball" },
          start: { in: { type: "world" }, place: { position: { x: offset, y: 0.02, z }, rotation: still } },
        }]);
        const stage: IAutoMovieStaging = {
          ...scene,
          bodies: scene.bodies.map((body) => body.id !== "market" ? body : {
            ...body, start: { in: { type: "world" }, place: { position: { x: offset, y: 0, z: 0 }, rotation: still } },
          }),
        };
        assert.ok(compiler.replace([stage, marketDecl(), ball]).success);
        const answer = compiler.staging.motion({ staging: stage.id });
        assert.ok(answer.value);
        const issues = answer.success ? [] : answer.errors;
        const motion = answer.value;
        const bounds = AutoMovieKinematicsMotionBounding.bound({
          motion, interval: { start: 0.5, end: 2.5 }, bodies: null, links: false,
        });
        const detail = JSON.stringify({ bounds, work, times: motion.curves.map((curve) => [...curve.times]), issues });
        assert.ok(bounds.success && bounds.value.length === 2 && bounds.value.every((b) =>
          Number.isFinite(b.speed) && Number.isFinite(b.turn)), detail);
        assert.deepEqual(issues.map(({ kind, value }) => [kind, value]), z === 2 ? [["missed", "active"]] : [], detail);
        assert.ok(work.every((entry) => entry.reads <= 48), detail);
        work.length = 0;
        if (z === 2) {
          assert.match(issues[0]!.reason, /puddle/);
          assert.deepEqual(issues[0]!.segments, ["statements", 5, "groups", 0, "statements", 0]);
        }
        return answer;
      };
      const blocked = check(2);
      check(6);
      assert.deepEqual(check(2), blocked);
    });

    test("checks a changed diagonal panel inside equal bounds", () => {
      const work: { body: string; reads: number }[] = [];
      using _player = countBodyReads(work);
      using compiler = new AutoMovieCompiler();
      const check = (z: number, end: number, turn: boolean) => {
        const env: IAutoMovieEnvironmentDeclaration = {
          ...marketDecl(), entries: ["open", "wrecked"].map((option, index) => ({
            type: "place", id: "panel", when: { axis: "stall", option },
            place: { turn: { x: 0, y: (turn && index ? 1 : -1) * Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) } },
            content: { type: "mass", height: 1, finish: { color: index ? "#555555" : "#bbbbbb", roughness: 0.5 },
              outline: { type: "rectangle", x: -2, z: -0.05, width: 4, depth: 0.1 } },
          })),
        };
        const stage = makeMarketStaging("diagonal", 0.5, [
          { type: "instant", id: "begin", at: { type: "second", second: 0 } },
          switchAt("wrecked"),
          {
            type: "path", id: "walk",
            during: { type: "interval", from: { type: "instant", id: "begin" }, to: { type: "instant", id: "stop" } },
            course: {
              type: "points", frame: { type: "body", body: "walker" }, in: { type: "world" },
              points: [{ place: { x: -1.1, y: 0.2, z } }, { place: { x: end, y: 0.2, z } }],
              attitude: { type: "free" },
            },
            pace: { type: "even", ramp: 0.1 },
          },
        ], [{
          id: "walker", rig: { type: "reference", target: "rig", id: "ball" },
          start: { in: { type: "world" }, place: { position: { x: -1.1, y: 0.2, z }, rotation: still } },
        }]);
        assert.ok(compiler.replace([env, stage, ball]).success);
        const result = compiler.staging.motion({ staging: stage.id });
        assert.ok(result.value);
        const measured = work.splice(0);
        using fresh = new AutoMovieCompiler();
        assert.ok(fresh.replace([env, stage, ball]).success);
        assert.deepEqual(result, fresh.staging.motion({ staging: stage.id }));
        const cold = work.splice(0);
        const blocked = result.success ? [] : result.errors.filter((e) => e.reason.includes("remainder"));
        assert.deepEqual(blocked.map((item) => item.kind), z === 0.8 && turn ? ["missed"] : []);
        if (turn) {
          assert.ok(cold.some((entry) => entry.body === "walker" && entry.reads > 2));
          assert.ok(measured.length <= cold.length);
          assert.ok(measured.every((entry) => cold.some(
            (other) => other.body === entry.body && other.reads >= entry.reads,
          )));
        } else {
          assert.deepEqual({ measured, cold }, { measured: [], cold: [] });
        }
      };
      check(0.8, -0.5, true);
      check(0.3, -0.9, true);
      check(0.8, -0.5, false);
      check(0.8, -0.5, true);
    });

    test("applies grouped set changes at their solved times", () => {
      const executed: string[] = [];
      using compiler = new AutoMovieCompiler({
        observe(event) { if (event.type === "execute") executed.push(event.name); },
      });
      const group = (id: string, second: number, to: string): IAutoMovieStagingGroup => ({
        type: "group", id, statements: [
          { type: "instant", id: "hit", at: { type: "second", second } },
          switchAt(to, "hit"),
        ],
      });
      const first = group("a", 1, "wrecked");
      const nested = (second: number): IAutoMovieStaging => makeMarketStaging("stalls", 1, [
        { type: "group", id: "both", statements: [first, group("b", second, "open")] },
        { type: "choice", id: "choice", at: { type: "instant", id: "crash" }, groups: [
          { id: "selected", statements: [{ ...switchAt("rain"), axis: "weather" }] },
          { id: "ignored", statements: [switchAt("bad")] },
        ] },
      ]);
      const sequence: IAutoMovieSequence = {
        type: "sequence", id: "film", name: null, rate: { numerator: 24, denominator: 1 },
        entries: [{ type: "play", id: "play", shot: makeShot("s", "stalls", "market", 3),
          playbackRate: 1, trim: null, transition: null }],
      };
      assert.ok(compiler.replace([marketDecl(), nested(2), sequence]).success);
      const run = (stage: IAutoMovieStaging, restore: number) => {
        assert.ok(compiler.replace([marketDecl(), stage, sequence]).success);
        const result = compiler.staging.compile({ staging: "stalls" });
        assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
        const states = result.value.motion.environmentStates;
        assert.ok(states, JSON.stringify(result.value.motion.events));
        assert.deepEqual(states.map((s) => [s.from, s.choices['["market"]']]), [
          [0, { stall: "open", weather: "dry" }],
          [1, { stall: "wrecked", weather: "rain" }],
          [restore, { stall: "open", weather: "rain" }],
        ]);
        assert.equal(evaluateEnvironmentAxisChanges.sampleState(states, 1, "left")!.choices['["market"]']!.stall, "open");
        const next = compiler.staging.motion({
          staging: makeMarketStaging("next", 1), continues: { motion: result.value.motion, second: 1 },
        });
        assert.equal(next.value?.environmentStates?.[0]?.choices['["market"]']?.stall, "wrecked");
        const film = compiler.film.prepare("film");
        assert.ok(film.success);
        executed.length = 0;
        for (const time of [restore, 1, 0.5, 1]) {
          const sample: ReturnType<typeof film.value.read> = film.value.read(time);
          assert.ok(sample.success && sample.value.picture.type === "play");
          const ids: string[] = sample.value.picture.view.environment!.placements.map((p) => p.path[0]);
          assert.ok(ids.includes("lamp"));
          assert.equal(ids.includes("stall_rubble"), time === 1);
          assert.equal(ids.includes("stall_open"), time !== 1);
        }
        assert.equal(executed.filter((name) => name === "environment.layout").length, 0);
        return states;
      };
      const initial = run(nested(2), 2);
      // At 1.75 the identical shot shows a different stall in each edition.
      // Keep the readers live across the edit and undo, including shuffled seeks.
      const readers: (() => void)[] = [];
      const retain = (restore: number) => {
        const prepared = compiler.film.prepare("film");
        assert.ok(prepared.success);
        using fresh = new AutoMovieCompiler({ capacity: 0 });
        assert.ok(fresh.replace([marketDecl(), nested(restore), sequence]).success);
        const expected = fresh.staging.compile({ staging: "stalls" });
        assert.deepEqual(compiler.staging.compile({ staging: "stalls" }), expected);
        const independent = fresh.film.prepare("film");
        assert.ok(independent.success);
        assert.deepEqual(prepared.warnings, independent.warnings);
        const read = (reader: typeof prepared.value, second: number) => {
          const frame = reader.read(second);
          assert.ok(frame.success && frame.value.picture.type === "play");
          const paths = frame.value.picture.view.environment!.placements.map((p) => p.path.join("/"));
          const rubble = second >= 1 && second < restore;
          assert.equal(paths.some((path) => path.split("/")[0] === "stall_rubble"), rubble);
          assert.equal(paths.some((path) => path.split("/")[0] === "stall_open"), !rubble);
          return { paths, warnings: frame.warnings };
        };
        const times = [2, 1.75, 1.5, 1, 0.5, 1.75];
        const samples = times.map((second) => read(independent.value, second));
        readers.push(() => assert.deepEqual(times.map((second) => read(prepared.value, second)), samples));
        executed.length = 0;
        for (const replay of readers) replay();
        assert.deepEqual(executed, []);
      };
      retain(2);
      run(nested(1.5), 1.5);
      retain(1.5);
      assert.deepEqual(run(nested(2), 2), initial);
      retain(2);
      const flat = makeMarketStaging("stalls", 1, [
        switchAt("wrecked"), { ...switchAt("open", "restore"), id: "restoreStall" },
        { ...switchAt("rain"), id: "weather", axis: "weather" },
      ]);
      assert.deepEqual(run(flat, 2), initial);
      const location = { file: "stall.ts", line: 50, column: 2 };
      const bad = compiler.staging.motion({ staging: makeMarketStaging("bad", 1, [
        { type: "group", id: "nested", statements: [{ ...switchAt("unknown"), location }] },
        { ...switchAt("rain"), axis: "weather" },
      ]) });
      assert.ok(!bad.success);
      const error = bad.errors.find((item) => item.value === "unknown");
      assert.deepEqual(error?.segments, ["statements", 3, "statements", 0, "to"]);
      assert.deepEqual(error?.sources, [location]);
      assert.equal(bad.value?.environmentStates?.at(-1)?.choices['["market"]']?.weather, "rain");
    });

    test("keeps omitted choices absent and checks declared set axes", () => {
      using compiler = new AutoMovieCompiler();
      const stage = makeMarketStaging("weather", 1, [{ ...switchAt("rain"), axis: "weather" }]);
      const env = marketDecl({ lighting: "lit", weather: "dry" });
      const read = (current: IAutoMovieEnvironmentDeclaration) => {
        assert.ok(compiler.replace([current, stage]).success);
        const result = compiler.staging.motion({ staging: stage.id });
        const states = result.value?.environmentStates;
        assert.ok(states);
        assert.deepEqual(states[0]!.choices['["market"]'], current.choices);
        return result;
      };
      const motion = read(env);
      assert.deepEqual(motion.value!.environmentStates!.at(-1)!.choices['["market"]'], { lighting: "lit", weather: "rain" });
      const direct = compiler.environment.compile(env);
      assert.deepEqual(direct.value?.placements.map((p) => p.path[0]), ["lamp"]);
      const { axes, ...absent } = env;
      for (const current of [absent, { ...env, axes: {} }, { ...env, axes: { ...axes, stall: ["wrecked", "open"] as const } }]) {
        const checked = read(current);
        if (!("axes" in current) || Object.keys(current.axes ?? {}).length === 0) {
          assert.ok(!checked.success);
          assert.ok(checked.errors.some((e) => e.segments.at(-1) === "axis" && e.value === "weather"));
          assert.equal(checked.value!.environmentStates!.length, 1);
        }
      }
      const removed: IAutoMovieEnvironmentDeclaration = { ...env, axes: { weather: ["dry"] } };
      assert.ok(compiler.replace([removed]).success);
      const carried = compiler.staging.motion({
        staging: makeMarketStaging("next", 1), continues: { motion: motion.value!, second: 2 },
      });
      assert.ok(!carried.success && carried.errors.some((e) => e.value === "rain"));
      assert.deepEqual(carried.value?.environmentStates?.[0]?.choices['["market"]'], env.choices);
      assert.deepEqual(read(env), motion);
    });

    test("preserves warnings and causes from switched layouts", () => {
      const executed: string[] = [];
      using compiler = new AutoMovieCompiler({
        observe(event) { if (event.type === "execute") executed.push(event.name); },
      });
      const stage = makeMarketStaging("switches", 1, [
        switchAt("wrecked"), { ...switchAt("open", "restore"), id: "restoreStall" },
        { ...switchAt("wrecked", "again"), id: "againStall" },
        { type: "instant", id: "again", at: { type: "second", second: 2.5 } },
      ]);
      const market = marketDecl({ stall: "open" });
      const layout = (repair: boolean): IAutoMovieEnvironmentDeclaration => ({
        ...market,
        entries: [
          { type: "place", id: "rubble", when: { axis: "stall", option: "wrecked" },
            content: { type: "mass", height: 1, outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
              finish: { color: "#664433", ...(repair && { roughness: 0.5 }) } } },
          { type: "place", id: "item", when: { axis: "stall", option: "wrecked" },
            content: { type: "object", model: { type: "reference", target: "model", id: "missing" } } },
        ],
      });
      const check = (repair: boolean) => {
        const env = layout(repair);
        assert.ok(compiler.replace([env, stage]).success);
        const inactive = compiler.staging.motion({ staging: makeMarketStaging("inactive", 1) });
        assert.ok(inactive.success && !inactive.warnings?.some((w) => w.producer === "environment.finish"));
        executed.length = 0;
        const motion = compiler.staging.motion({ staging: stage.id });
        const compiled = compiler.staging.compile({ staging: stage.id });
        assert.ok(executed.filter((name) => name === "environment.layout").length <= 2);
        const direct = compiler.environment.compile({ ...env, choices: { stall: "wrecked" } });
        assert.ok(!direct.success && direct.value?.placements.some((p) => p.path[0] === "rubble"));
        assert.equal(direct.warnings?.length ?? 0, repair ? 0 : 1);
        for (const result of [motion, compiled]) {
          assert.ok(!result.success && result.value !== null);
          const causes = (rows: readonly IAutoMovieCompilerFinding[]) =>
            rows.flatMap((row) => row.causes ?? []).filter((cause) => cause.producer.startsWith("environment."));
          const fields = (item: IAutoMovieCompilerFinding) =>
            [item.severity, item.producer, item.kind, item.value, item.segments, item.reason];
          const expected = (item: IAutoMovieCompilerFinding) =>
            fields({ ...item, segments: ["bodies", 0, "rig", ...item.segments] });
          assert.deepEqual(causes(result.errors).map(fields), direct.errors.map(expected));
          assert.deepEqual(causes(result.warnings ?? []).map(fields), (direct.warnings ?? []).map(expected));
        }
        return motion;
      };
      const original = check(false);
      check(true);
      assert.deepEqual(check(false), original);
    });

  test("sets an environment axis at a staged instant", (): void => {
    const executed: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      const mkt = marketDecl();
      assert.ok(compiler.replace([mkt, stallDecl, ball]).success);

      // 1. Zero-work control: staging with no `set` statements produces no `environmentStates`.
      const noSet = makeMarketStaging("no-set", 1.0);
      assert.ok(compiler.add(noSet).success);
      const noSetRes = compiler.staging.compile({ staging: "no-set" });
      assert.ok(noSetRes.success, JSON.stringify(noSetRes.success ? null : noSetRes.errors));
      assert.equal(noSetRes.value.motion.environmentStates, undefined);

      // 2. Single change at `crash` (1.0 s), then moved by +0.4 s -> transition shifts by +0.4 s.
      //    Two axes changing at ONE instant (`crash`) compile 1 new layout; returning to earlier state
      //    at `restore` compiles 0 extra layouts and yields a place equal to the initial state;
      //    sampling left/right of `crash` compiles 0 layouts.
      executed.splice(0);
      const twoAtOnce = makeMarketStaging("two-at-once", 1.0, [
        { type: "set", id: "wreck", occurrence: ["market"], axis: "stall", to: "wrecked", at: { type: "instant", id: "crash" } },
        { type: "set", id: "storm", occurrence: ["market"], axis: "weather", to: "rain", at: { type: "instant", id: "crash" } },
        { type: "set", id: "rebuild", occurrence: ["market"], axis: "stall", to: "open", at: { type: "instant", id: "restore" } },
        { type: "set", id: "clear", occurrence: ["market"], axis: "weather", to: "dry", at: { type: "instant", id: "restore" } },
      ]);
      assert.ok(compiler.add(twoAtOnce).success);
      const res1 = compiler.staging.compile({ staging: "two-at-once" });
      assert.ok(res1.success, JSON.stringify(res1.success ? null : res1.errors));
      const states1 = res1.value.motion.environmentStates;
      assert.ok(states1 !== undefined && states1.length === 3, JSON.stringify(states1));
      assert.equal(states1[0]!.from, 0);
      assert.equal(states1[1]!.from, 1.0);
      assert.equal(states1[2]!.from, 2.0);
      // Left-limit before 1.0 s sees open/dry; right-limit from 1.0 s sees wrecked/rain; exact instant (omitted side) sees wrecked/rain; return at 2.0 s equals start.
      const beforeCrash = evaluateEnvironmentAxisChanges.sampleState(states1, 1.0, "left");
      const atCrashExact = evaluateEnvironmentAxisChanges.sampleState(states1, 1.0);
      const atCrash = evaluateEnvironmentAxisChanges.sampleState(states1, 1.0, "right");
      const atRestore = evaluateEnvironmentAxisChanges.sampleState(states1, 2.0, "right");
      assert.deepEqual(beforeCrash?.choices['["market"]'], { stall: "open", weather: "dry" });
      assert.deepEqual(atCrashExact?.choices['["market"]'], { stall: "wrecked", weather: "rain" });
      assert.deepEqual(atCrash?.choices['["market"]'], { stall: "wrecked", weather: "rain" });
      assert.deepEqual(atRestore?.choices['["market"]'], beforeCrash?.choices['["market"]']);
      // Work bound: 4 changes across 2 distinct combinations prepared at most 2 layouts (0 on return, 0 on sampling).
      const layoutRuns = executed.filter((n) => n === "environment.layout").length;
      assert.ok(layoutRuns <= 2, `Expected <= 2 distinct environment.layout runs for 2 combos, got ${layoutRuns}`);

      // Untouched lamp keeps exact id and frame across both layouts; return layout equals initial layout.
      const openCompiled = compiler.environment.compile({ ...mkt, choices: beforeCrash!.choices['["market"]']! });
      const wreckedCompiled = compiler.environment.compile({ ...mkt, choices: atCrash!.choices['["market"]']! });
      const restoredCompiled = compiler.environment.compile({ ...mkt, choices: atRestore!.choices['["market"]']! });
      assert.ok(openCompiled.success && wreckedCompiled.success && restoredCompiled.success);
      assert.deepEqual(restoredCompiled.value, openCompiled.value);
      const openLamp = openCompiled.value.placements.find((p) => p.path[0] === "lamp")!;
      const wreckedLamp = wreckedCompiled.value.placements.find((p) => p.path[0] === "lamp")!;
      assert.ok(openLamp && wreckedLamp);
      assert.deepEqual(wreckedLamp.frame, openLamp.frame);
      assert.equal(wreckedLamp.id, openLamp.id);

      // Move crash by +0.4 s (1.0 -> 1.4 s): transition shifts by exactly 0.4 s.
      const shifted = makeMarketStaging("two-at-once", 1.4, [
        { type: "set", id: "wreck", occurrence: ["market"], axis: "stall", to: "wrecked", at: { type: "instant", id: "crash" } },
      ]);
      assert.ok(compiler.update(shifted).success);
      const shiftedRes = compiler.staging.compile({ staging: "two-at-once" });
      assert.ok(shiftedRes.success, JSON.stringify(shiftedRes.success ? null : shiftedRes.errors));
      assert.ok(Math.abs(shiftedRes.value.motion.environmentStates![1]!.from - 1.4) < 1e-6);

      // 3. Two occurrences of one stall (`stallA`, `stallB`): changing `stallA` leaves `stallB` untouched.
      const twoStalls: IAutoMovieStaging = {
        type: "staging",
        id: "two-stalls",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "stop" },
        bodies: [
          { id: "stallA", rig: { type: "reference", target: "environment", id: "stall-unit" }, fixed: true, start: { in: { type: "world" }, place: origin } },
          { id: "stallB", rig: { type: "reference", target: "environment", id: "stall-unit" }, fixed: true, start: { in: { type: "world" }, place: { position: { x: 10, y: 0, z: 0 }, rotation: still } } },
        ],
        statements: [
          { type: "instant", id: "hit", at: { type: "second", second: 0.5 } },
          { type: "instant", id: "stop", at: { type: "second", second: 1.0 } },
          { type: "set", id: "wreckA", occurrence: ["stallA"], axis: "stall", to: "wrecked", at: { type: "instant", id: "hit" } },
        ],
      };
      assert.ok(compiler.add(twoStalls).success);
      const twoStallsRes = compiler.staging.compile({ staging: "two-stalls" });
      assert.ok(twoStallsRes.success, JSON.stringify(twoStallsRes.success ? null : twoStallsRes.errors));
      const afterHit = evaluateEnvironmentAxisChanges.sampleState(twoStallsRes.value.motion.environmentStates!, 0.5, "right");
      assert.deepEqual(afterHit?.choices['["stallA"]'], { stall: "wrecked" });
      assert.equal(afterHit?.choices['["stallB"]'], undefined);

      // 4. Same-instant conflict on one axis reports both change ids and keeps the first declared.
      const conflicted = makeMarketStaging("conflicted", 1.0, [
        { type: "set", id: "firstSet", occurrence: ["market"], axis: "stall", to: "wrecked", at: { type: "instant", id: "crash" } },
        { type: "set", id: "secondSet", occurrence: ["market"], axis: "stall", to: "open", at: { type: "instant", id: "crash" } },
      ]);
      assert.ok(compiler.add(conflicted).success);
      const conflictRes = compiler.staging.compile({ staging: "conflicted" });
      assert.equal(conflictRes.success, false);
      assert.ok(
        conflictRes.errors.some(
          (e) => e.kind === "conflict" && e.reason.includes("firstSet") && e.reason.includes("secondSet"),
        ),
        JSON.stringify(conflictRes.errors),
      );
      const afterConflict = evaluateEnvironmentAxisChanges.sampleState(conflictRes.value!.motion.environmentStates!, 1.0, "right");
      assert.equal(afterConflict?.choices['["market"]']?.stall, "wrecked", "First declared change must hold");

      // 5. Person on a removed bench -> one finding naming the bench and the instant.
      //    Piece beginning 0.3 m beside ended bench -> one finding with 0.3 m.
      const supportAndNear = makeMarketStaging(
        "support-and-near",
        1.0,
        [
          { type: "set", id: "wreckBench", occurrence: ["market"], axis: "stall", to: "wrecked", at: { type: "instant", id: "crash" } },
          ...heldBefore(-3),
        ],
        [
          {
            id: "sitter",
            rig: { type: "reference", target: "rig", id: "ball" },
            start: { in: { type: "world" }, place: { position: { x: -3, y: 0.5, z: 0 }, rotation: still } },
          },
          {
            id: "pieceNear",
            rig: { type: "reference", target: "rig", id: "ball" },
            exists: { type: "interval", from: { type: "instant", id: "crash" }, to: { type: "instant", id: "stop" } },
            start: { in: { type: "world" }, place: { position: { x: -2.2, y: 0.25, z: 0 }, rotation: still } },
          },
        ],
      );
      assert.ok(compiler.add(supportAndNear).success);
      const supportRes = compiler.staging.compile({ staging: "support-and-near" });
      assert.equal(supportRes.success, false);
      assert.ok(
        supportRes.errors.some((e) => e.reason.includes("bench") && e.reason.includes("1")),
        `Expected support-loss finding naming bench and instant, got ${JSON.stringify(supportRes.errors)}`,
      );
      assert.ok(
        supportRes.errors.some((e) => e.reason.includes("0.3") && e.reason.includes("bench")),
        `Expected 0.3 m ended-matter finding, got ${JSON.stringify(supportRes.errors)}`,
      );

      // 6. Continuation carries ending states into the next scene unless it states others.
      const scene1 = makeMarketStaging("scene1", 0.5, [
        { type: "set", id: "wreckScene1", occurrence: ["market"], axis: "stall", to: "wrecked", at: { type: "instant", id: "crash" } },
      ]);
      const scene2 = makeMarketStaging("scene2", 0.5);
      assert.ok(compiler.add(scene1).success && compiler.add(scene2).success);
      const s1 = compiler.staging.compile({ staging: "scene1" });
      assert.ok(s1.success, JSON.stringify(s1.success ? null : s1.errors));
      const s2 = compiler.staging.compile({
        staging: "scene2",
        continues: { motion: s1.value.motion, second: s1.value.motion.interval.end },
      });
      assert.ok(s2.success, JSON.stringify(s2.success ? null : s2.errors));
      assert.equal(
        s2.value.motion.environmentStates?.[0]?.choices['["market"]']?.stall,
        "wrecked",
        "Continuing scene must inherit ending axis state",
      );

      // 7. Actual Film reader switches environment across left / exact / right / return with 0
      //    environment.layout executions during frame sampling, keeping untouched lamp id & frame.
      const marketFilmStaging = makeMarketStaging("market-film-staging", 1.0, [
        { type: "set", id: "wreck", occurrence: ["market"], axis: "stall", to: "wrecked", at: { type: "instant", id: "crash" } },
        { type: "set", id: "storm", occurrence: ["market"], axis: "weather", to: "rain", at: { type: "instant", id: "crash" } },
        { type: "set", id: "rebuild", occurrence: ["market"], axis: "stall", to: "open", at: { type: "instant", id: "restore" } },
        { type: "set", id: "clear", occurrence: ["market"], axis: "weather", to: "dry", at: { type: "instant", id: "restore" } },
      ]);
      const marketSeq: IAutoMovieSequence = {
        type: "sequence",
        id: "market-film",
        name: "Market",
        rate: { numerator: 24, denominator: 1 },
        entries: [
          { type: "play", id: "play-market", shot: makeShot("shot-market", "market-film-staging", "market", 3.0), playbackRate: 1, trim: null, transition: null },
        ],
      };
      assert.ok(compiler.add(marketFilmStaging).success && compiler.add(marketSeq).success);
      const preparedFilm = compiler.film.prepare("market-film");
      assert.ok(preparedFilm.success, JSON.stringify(preparedFilm.success ? null : preparedFilm.errors));
      executed.splice(0);
      const filmBefore = preparedFilm.value.read(0.5);
      const filmAt = preparedFilm.value.read(1.0);
      const filmAfter = preparedFilm.value.read(1.5);
      const filmRestored = preparedFilm.value.read(2.2);
      assert.ok(filmBefore.success && filmAt.success && filmAfter.success && filmRestored.success);
      assert.equal(
        executed.filter((n) => n === "environment.layout").length,
        0,
        "Sampling Film views across axis transitions must execute 0 environment.layout queries",
      );
      const envIdsOf = (frame: typeof filmBefore): readonly string[] => {
        assert.ok(frame.success && frame.value.picture.type === "play");
        const env = frame.value.picture.view.environment;
        assert.ok(env !== null);
        return env.placements.map((p) => p.path[0]!).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      };
      assert.deepEqual(envIdsOf(filmBefore), ["bench", "lamp", "stall_open"]);
      assert.deepEqual(envIdsOf(filmAt), ["lamp", "puddle", "stall_rubble"]);
      assert.deepEqual(envIdsOf(filmAfter), ["lamp", "puddle", "stall_rubble"]);
      assert.deepEqual(envIdsOf(filmRestored), ["bench", "lamp", "stall_open"]);
      assert.ok(filmBefore.value.picture.type === "play" && filmAfter.value.picture.type === "play");
      const lampFilmBefore = filmBefore.value.picture.view.environment!.placements.find((p) => p.path[0] === "lamp")!;
      const lampFilmAfter = filmAfter.value.picture.view.environment!.placements.find((p) => p.path[0] === "lamp")!;
      assert.equal(lampFilmAfter.id, lampFilmBefore.id);
      assert.deepEqual(lampFilmAfter.frame, lampFilmBefore.frame);

      // 8. Two occurrences (`stallA`, `stallB`) in BOTH declaration orderings through Film view:
      //    changing `stallA` must never bleed into `stallB`, regardless of body order.
      const stallADecl: IAutoMovieEnvironmentDeclaration = { ...stallDecl, id: "stallA" };
      const stallBDecl: IAutoMovieEnvironmentDeclaration = { ...stallDecl, id: "stallB" };
      assert.ok(compiler.add(stallADecl).success && compiler.add(stallBDecl).success);
      for (const order of [["stallA", "stallB"], ["stallB", "stallA"]] as const) {
        const pairStagingId = `pair-${order[0]}-${order[1]}`;
        const pairStaging: IAutoMovieStaging = {
          type: "staging",
          id: pairStagingId,
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          gravity: { x: 0, y: -9.81, z: 0 },
          clearance: null,
          end: { type: "instant", id: "stop" },
          bodies: order.map((id, idx) => ({
            id,
            rig: { type: "reference" as const, target: "environment" as const, id },
            fixed: true,
            start: { in: { type: "world" as const }, place: { position: { x: idx * 10, y: 0, z: 0 }, rotation: still } },
          })),
          statements: [
            { type: "instant", id: "hit", at: { type: "second", second: 0.5 } },
            { type: "instant", id: "stop", at: { type: "second", second: 1.0 } },
            { type: "set", id: "wreckA", occurrence: ["stallA"], axis: "stall", to: "wrecked", at: { type: "instant", id: "hit" } },
          ],
        };
        const pairSeq: IAutoMovieSequence = {
          type: "sequence",
          id: `film-${pairStagingId}`,
          name: pairStagingId,
          rate: { numerator: 24, denominator: 1 },
          entries: [
            { type: "play", id: "play-b", shot: makeShot(`shot-b-${pairStagingId}`, pairStagingId, "stallB", 1.0), playbackRate: 1, trim: null, transition: null },
            { type: "play", id: "play-a", shot: makeShot(`shot-a-${pairStagingId}`, pairStagingId, "stallA", 1.0), playbackRate: 1, trim: null, transition: null },
          ],
        };
        assert.ok(compiler.add(pairStaging).success && compiler.add(pairSeq).success);
        const prep = compiler.film.prepare(`film-${pairStagingId}`);
        assert.ok(prep.success, JSON.stringify(prep.success ? null : prep.errors));
        // Play B is [0, 1.0), Play A is [1.0, 2.0):
        const bBefore = prep.value.read(0.2);
        const bAfter = prep.value.read(0.8);
        const aBefore = prep.value.read(1.2);
        const aAfter = prep.value.read(1.8);
        assert.ok(bBefore.success && bAfter.success && aBefore.success && aAfter.success);
        // Untouched stallB keeps canopy + frame + lighting identical before and after hit in BOTH orderings.
        assert.deepEqual(envIdsOf(bBefore), ["canopy", "frame"]);
        assert.deepEqual(envIdsOf(bAfter), ["canopy", "frame"]);
        assert.ok(bBefore.value.picture.type === "play" && bAfter.value.picture.type === "play");
        assert.deepEqual(bAfter.value.picture.view.lighting, bBefore.value.picture.view.lighting);
        // Targeted stallA drops canopy after hit in BOTH orderings.
        assert.deepEqual(envIdsOf(aBefore), ["canopy", "frame"]);
        assert.deepEqual(envIdsOf(aAfter), ["frame"]);
      }

      // 9. Real route (`type: "path"`) whose actual compiled remainder is blocked by newly added
      //    matter (`puddle` at (2, 0, 2) or `stall_rubble` at (0, 0, 0)) vs clear route control.
      const routeBlocked = makeMarketStaging(
        "route-blocked",
        1.0,
        [
          { type: "set", id: "stormBlock", occurrence: ["market"], axis: "weather", to: "rain", at: { type: "instant", id: "crash" } },
          {
            type: "path",
            id: "walkAcross",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "stop" } },
            course: {
              type: "points",
              frame: { type: "body", body: "walker" },
              in: { type: "world" },
              points: [
                { place: { x: 0, y: 0.02, z: 2 } },
                { place: { x: 4, y: 0.02, z: 2 } },
              ],
              attitude: { type: "free" },
            },
            pace: { type: "even", ramp: 0.1 },
          },
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
        ],
        [
          {
            id: "walker",
            rig: { type: "reference", target: "rig", id: "ball" },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0.02, z: 2 }, rotation: still } },
          },
        ],
      );
      const routeClear = makeMarketStaging(
        "route-clear",
        1.0,
        [
          { type: "set", id: "stormClear", occurrence: ["market"], axis: "weather", to: "rain", at: { type: "instant", id: "crash" } },
          {
            type: "path",
            id: "walkClear",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "stop" } },
            course: {
              type: "points",
              frame: { type: "body", body: "walker" },
              in: { type: "world" },
              points: [
                { place: { x: 0, y: 0.02, z: 6 } },
                { place: { x: 4, y: 0.02, z: 6 } },
              ],
              attitude: { type: "free" },
            },
            pace: { type: "even", ramp: 0.1 },
          },
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
        ],
        [
          {
            id: "walker",
            rig: { type: "reference", target: "rig", id: "ball" },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0.02, z: 6 }, rotation: still } },
          },
        ],
      );
      assert.ok(compiler.add(routeBlocked).success && compiler.add(routeClear).success);
      const blockedRes = compiler.staging.compile({ staging: "route-blocked" });
      assert.equal(blockedRes.success, false, "Blocked route remainder must fail");
      assert.ok(
        blockedRes.errors.some((e) => e.kind === "missed" && e.reason.includes("walkAcross") && e.reason.includes("puddle")),
        JSON.stringify(blockedRes.errors),
      );
      const clearRes = compiler.staging.compile({ staging: "route-clear" });
      assert.ok(clearRes.success, JSON.stringify(clearRes.success ? null : clearRes.errors));

      // 10. Support-loss negative controls: open-y relation and relation to removed bench still
      //     report support loss; surviving world support suppresses it.
      const makeSupportCase = (
        id: string,
        replacement: IAutoMovieStaging["statements"][number],
      ): IAutoMovieStaging =>
        makeMarketStaging(
          id,
          1.0,
          [
            { type: "set", id: "wreckBench", occurrence: ["market"], axis: "stall", to: "wrecked", at: { type: "instant", id: "crash" } },
            replacement,
            ...heldBefore(-3),
          ],
          [
            {
              id: "sitter",
              rig: { type: "reference", target: "rig", id: "ball" },
              start: { in: { type: "world" }, place: { position: { x: -3, y: 0.5, z: 0 }, rotation: still } },
            },
          ],
        );
      const openYCase = makeSupportCase("support-open-y", {
        type: "relation",
        id: "openHold",
        during: { type: "interval", from: { type: "instant", id: "crash" }, to: { type: "instant", id: "stop" } },
        a: { type: "body", body: "sitter" },
        b: { type: "world" },
        meet: "frames",
        hold: { y: { type: "open" } },
      });
      const removedTargetCase = makeSupportCase("support-removed-target", {
        type: "relation",
        id: "deadHold",
        during: { type: "interval", from: { type: "instant", id: "crash" }, to: { type: "instant", id: "stop" } },
        a: { type: "body", body: "sitter" },
        b: { type: "body", body: "market", frame: "bench" },
        meet: "frames",
      });
      const survivingWorldCase = makeSupportCase("support-surviving-world", {
        type: "relation",
        id: "worldHold",
        during: { type: "interval", from: { type: "instant", id: "crash" }, to: { type: "instant", id: "stop" } },
        a: { type: "body", body: "sitter" },
        b: { type: "world" },
        meet: "frames",
      });
      assert.ok(
        compiler.add(openYCase).success &&
        compiler.add(removedTargetCase).success &&
        compiler.add(survivingWorldCase).success,
      );
      const openYRes = compiler.staging.compile({ staging: "support-open-y" });
      assert.equal(openYRes.success, false, "Open-y relation must NOT satisfy vertical support");
      assert.ok(openYRes.errors.some((e) => e.reason.includes("bench")), JSON.stringify(openYRes.errors));
      const removedTargetRes = compiler.staging.compile({ staging: "support-removed-target" });
      assert.equal(removedTargetRes.success, false, "Relation to removed bench must NOT satisfy support");
      assert.ok(removedTargetRes.errors.some((e) => e.reason.includes("bench")), JSON.stringify(removedTargetRes.errors));
      const survivingRes = compiler.staging.compile({ staging: "support-surviving-world" });
      assert.ok(
        !(!survivingRes.success && survivingRes.errors.some((e) => e.reason.includes("loses support"))),
        JSON.stringify(survivingRes.success ? null : survivingRes.errors),
      );

      // 11. Unknown subpath reports `reference`; switched-state compile fault propagates.
      const unknownSub = makeMarketStaging("unknown-sub", 1.0, [
        { type: "set", id: "badSub", occurrence: ["market", "no-such-stall"], axis: "stall", to: "wrecked", at: { type: "instant", id: "crash" } },
      ]);
      const faultyEnv: IAutoMovieEnvironmentDeclaration = {
        type: "environment",
        id: "faulty-market",
        axes: { mode: ["clean", "broken"] },
        choices: { mode: "clean" },
        entries: [
          {
            type: "place",
            id: "broken_obj",
            when: { axis: "mode", option: "broken" },
            place: { offset: { x: 0, y: 0, z: 0 } },
            content: { type: "object", model: { type: "reference", target: "model", id: "missing-model-d2" } },
          },
        ],
      };
      const faultStaging: IAutoMovieStaging = {
        type: "staging",
        id: "fault-propagates",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "stop" },
        bodies: [
          { id: "faulty", rig: { type: "reference", target: "environment", id: "faulty-market" }, fixed: true, start: { in: { type: "world" }, place: origin } },
        ],
        statements: [
          { type: "instant", id: "boom", at: { type: "second", second: 0.5 } },
          { type: "instant", id: "stop", at: { type: "second", second: 1.0 } },
          { type: "set", id: "triggerFault", occurrence: ["faulty"], axis: "mode", to: "broken", at: { type: "instant", id: "boom" } },
        ],
      };
      assert.ok(compiler.add(unknownSub).success && compiler.add(faultyEnv).success && compiler.add(faultStaging).success);
      const unknownSubRes = compiler.staging.compile({ staging: "unknown-sub" });
      assert.equal(unknownSubRes.success, false);
      assert.ok(unknownSubRes.errors.some((e) => e.kind === "reference"), JSON.stringify(unknownSubRes.errors));
      const faultRes = compiler.staging.compile({ staging: "fault-propagates" });
      assert.equal(faultRes.success, false, "Compile fault in switched environment state must propagate");
      assert.ok(faultRes.errors.some((e) => e.reason.includes("faulty-market")), JSON.stringify(faultRes.errors));

      // 12. Canonical occurrence identity catches alias conflict (`["marketBody"]` vs `["market"]`
      //     addressing the same unique body at the same instant).
      const aliasConflictStaging: IAutoMovieStaging = {
        type: "staging",
        id: "alias-conflict",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "stop" },
        bodies: [
          {
            id: "marketBody",
            rig: { type: "reference", target: "environment", id: "market" },
            fixed: true,
            start: { in: { type: "world" }, place: origin },
          },
        ],
        statements: [
          { type: "instant", id: "crash", at: { type: "second", second: 1.0 } },
          { type: "instant", id: "stop", at: { type: "second", second: 2.0 } },
          { type: "set", id: "byBody", occurrence: ["marketBody"], axis: "stall", to: "wrecked", at: { type: "instant", id: "crash" } },
          { type: "set", id: "byDecl", occurrence: ["market"], axis: "stall", to: "open", at: { type: "instant", id: "crash" } },
        ],
      };
      assert.ok(compiler.add(aliasConflictStaging).success);
      const aliasConflictRes = compiler.staging.compile({ staging: "alias-conflict" });
      assert.equal(aliasConflictRes.success, false, "Aliased body/decl occurrence conflict must fail");
      assert.ok(
        aliasConflictRes.errors.some(
          (e) => e.kind === "conflict" && e.reason.includes("byBody") && e.reason.includes("byDecl"),
        ),
        JSON.stringify(aliasConflictRes.errors),
      );
      assert.equal(
        evaluateEnvironmentAxisChanges.sampleState(aliasConflictRes.value!.motion.environmentStates!, 1.0, "right")
          ?.choices['["marketBody"]']?.stall,
        "wrecked",
      );

      // 13. Blocker removed BEFORE mover arrives on its active span produces NO false positive.
      const blockerClearedBeforeArrival = makeMarketStaging(
        "route-cleared-before-arrival",
        0.4,
        [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "clearEarly", at: { type: "second", second: 0.7 } },
          { type: "set", id: "stormBrief", occurrence: ["market"], axis: "weather", to: "rain", at: { type: "instant", id: "crash" } },
          { type: "set", id: "dryBeforeArrival", occurrence: ["market"], axis: "weather", to: "dry", at: { type: "instant", id: "clearEarly" } },
          {
            type: "path",
            id: "walkLate",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "stop" } },
            course: {
              type: "points",
              frame: { type: "body", body: "walker" },
              in: { type: "world" },
              points: [
                { place: { x: 0, y: 0.02, z: 2 } },
                { place: { x: 4, y: 0.02, z: 2 } },
              ],
              attitude: { type: "free" },
            },
            pace: { type: "even", ramp: 0.1 },
          },
        ],
        [
          {
            id: "walker",
            rig: { type: "reference", target: "rig", id: "ball" },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0.02, z: 2 }, rotation: still } },
          },
        ],
      );
      assert.ok(compiler.add(blockerClearedBeforeArrival).success);
      const clearedBeforeRes = compiler.staging.compile({ staging: "route-cleared-before-arrival" });
      assert.ok(clearedBeforeRes.success, JSON.stringify(clearedBeforeRes.success ? null : clearedBeforeRes.errors));

      // 14. Real shared-declaration two-occurrence Film proof: ONE shared stall part-space layout
      //     instantiated twice (`stallA`, `stallB`) inside ONE market environment in BOTH child
      //     declaration orderings (`[stallA, stallB]` and `[stallB, stallA]`). Changing ONLY
      //     `[market, stallA]` switches `stallA` in the Film view while `stallB` keeps `canopy`
      //     and identical frame, id and lighting.
      const sharedStallLayout: NonNullable<IAutoMovieEnvironmentDeclaration["space"]>["layout"] = {
        type: "environment",
        id: "shared-stall-layout",
        axes: { stall: ["open", "wrecked"] },
        choices: { stall: "open" },
        entries: stallDecl.entries,
      };
      for (const order of [["stallA", "stallB"], ["stallB", "stallA"]] as const) {
        const envId = `shared-market-${order[0]}-${order[1]}`;
        const sharedEnv: IAutoMovieEnvironmentDeclaration = {
          type: "environment",
          id: envId,
          entries: [],
          space: {
            type: "space",
            id: `${envId}-root`,
            places: [],
            children: order.map((childName, idx) => ({
              name: childName,
              frame: { xyz: [idx * 10, 0, 0] as const, xyzw: [0, 0, 0, 1] as const },
              space: { type: "space", id: "shared-stall-space", places: [], layout: sharedStallLayout },
            })),
          },
        };
        const sharedStaging: IAutoMovieStaging = {
          type: "staging",
          id: `staging-${envId}`,
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          gravity: { x: 0, y: -9.81, z: 0 },
          clearance: null,
          end: { type: "instant", id: "stop" },
          bodies: [
            { id: envId, rig: { type: "reference", target: "environment", id: envId }, fixed: true, start: { in: { type: "world" }, place: origin } },
          ],
          statements: [
            { type: "instant", id: "hit", at: { type: "second", second: 0.5 } },
            { type: "instant", id: "stop", at: { type: "second", second: 1.0 } },
            { type: "set", id: "wreckChildA", occurrence: [envId, "stallA"], axis: "stall", to: "wrecked", at: { type: "instant", id: "hit" } },
          ],
        };
        const sharedSeq: IAutoMovieSequence = {
          type: "sequence",
          id: `film-${envId}`,
          name: envId,
          rate: { numerator: 24, denominator: 1 },
          entries: [
            { type: "play", id: "play-shared", shot: makeShot(`shot-${envId}`, `staging-${envId}`, envId, 1.0), playbackRate: 1, trim: null, transition: null },
          ],
        };
        assert.ok(
          compiler.add(sharedEnv).success &&
          compiler.add(sharedStaging).success &&
          compiler.add(sharedSeq).success,
        );
        const prepShared = compiler.film.prepare(`film-${envId}`);
        assert.ok(prepShared.success, JSON.stringify(prepShared.success ? null : prepShared.errors));
        executed.splice(0);
        const beforeShared = prepShared.value.read(0.2);
        const afterShared = prepShared.value.read(0.8);
        assert.ok(beforeShared.success && afterShared.success);
        assert.equal(executed.filter((n) => n === "environment.layout").length, 0);
        assert.ok(beforeShared.value.picture.type === "play" && afterShared.value.picture.type === "play");
        const beforePlacements = beforeShared.value.picture.view.environment!.placements;
        const afterPlacements = afterShared.value.picture.view.environment!.placements;
        const pathsOf = (list: typeof beforePlacements): readonly string[] =>
          list.map((p) => p.path.join("/")).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
        assert.deepEqual(pathsOf(beforePlacements), [
          "stallA/canopy/facade",
          "stallA/frame/facade",
          "stallB/canopy/facade",
          "stallB/frame/facade",
        ]);
        assert.deepEqual(pathsOf(afterPlacements), [
          "stallA/frame/facade",
          "stallB/canopy/facade",
          "stallB/frame/facade",
        ]);
        const bCanopyBefore = beforePlacements.find((p) => p.path[0] === "stallB" && p.path[1] === "canopy")!;
        const bCanopyAfter = afterPlacements.find((p) => p.path[0] === "stallB" && p.path[1] === "canopy")!;
        assert.equal(bCanopyAfter.id, bCanopyBefore.id);
        assert.deepEqual(bCanopyAfter.frame, bCanopyBefore.frame);
        assert.deepEqual(afterShared.value.picture.view.lighting, beforeShared.value.picture.view.lighting);
      }

      // 15. Body id != declaration id (`marketBody` -> `market`): Film switches cleanly across
      //     before/at/after with 0 `environment.layout` executions on repeated/warm reads.
      const aliasedFilmStaging: IAutoMovieStaging = {
        type: "staging",
        id: "aliased-film-staging",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "stop" },
        bodies: [
          { id: "marketBody", rig: { type: "reference", target: "environment", id: "market" }, fixed: true, start: { in: { type: "world" }, place: origin } },
        ],
        statements: [
          { type: "instant", id: "crash", at: { type: "second", second: 1.0 } },
          { type: "instant", id: "stop", at: { type: "second", second: 2.0 } },
          { type: "set", id: "wreckAliased", occurrence: ["marketBody"], axis: "stall", to: "wrecked", at: { type: "instant", id: "crash" } },
        ],
      };
      const aliasedSeq: IAutoMovieSequence = {
        type: "sequence",
        id: "aliased-market-film",
        name: "AliasedMarket",
        rate: { numerator: 24, denominator: 1 },
        entries: [
          { type: "play", id: "play-aliased", shot: makeShot("shot-aliased", "aliased-film-staging", "market", 2.0), playbackRate: 1, trim: null, transition: null },
        ],
      };
      assert.ok(compiler.add(aliasedFilmStaging).success && compiler.add(aliasedSeq).success);
      const prepAliased = compiler.film.prepare("aliased-market-film");
      assert.ok(prepAliased.success, JSON.stringify(prepAliased.success ? null : prepAliased.errors));
      executed.splice(0);
      const aliasedBefore = prepAliased.value.read(0.5);
      const aliasedAfter = prepAliased.value.read(1.5);
      const aliasedWarm = prepAliased.value.read(1.5);
      assert.ok(aliasedBefore.success && aliasedAfter.success && aliasedWarm.success);
      assert.equal(executed.filter((n) => n === "environment.layout").length, 0);
      assert.deepEqual(envIdsOf(aliasedBefore), ["bench", "lamp", "stall_open"]);
      assert.deepEqual(envIdsOf(aliasedAfter), ["lamp", "stall_rubble"]);
      assert.deepEqual(envIdsOf(aliasedWarm), ["lamp", "stall_rubble"]);

      // 16. Curved excursion with coinciding endpoints (`t=1.2 -> 1.7 -> 2.2` returning to start)
      //     must still detect newly active `puddle` at the excursion apex `(2, 0.02, 2)`, while an
      //     identical excursion clear of `puddle` (`z=6`) passes cleanly.
      const makeExcursionStaging = (id: string, z: number): IAutoMovieStaging => ({
        type: "staging",
        id,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.01 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "stop" },
        bodies: [
          { id: "market", rig: { type: "reference", target: "environment", id: "market" }, fixed: true, start: { in: { type: "world" }, place: origin } },
          { id: "walker", rig: { type: "reference", target: "rig", id: "ball" }, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.02, z }, rotation: still } } },
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "crash", at: { type: "second", second: 0.2 } },
          { type: "instant", id: "t1", at: { type: "second", second: 1.2 } },
          { type: "instant", id: "apex", at: { type: "second", second: 1.7 } },
          { type: "instant", id: "t2", at: { type: "second", second: 2.2 } },
          { type: "instant", id: "stop", at: { type: "second", second: 4.2 } },
          { type: "set", id: "rainExcursion", occurrence: ["market"], axis: "weather", to: "rain", at: { type: "instant", id: "crash" } },
          {
            type: "path",
            id: "excursionPath",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "stop" } },
            course: {
              type: "points",
              frame: { type: "body", body: "walker" },
              in: { type: "world" },
              points: [
                { place: { x: 0, y: 0.02, z }, at: { type: "instant", id: "start" } },
                { place: { x: 0, y: 0.02, z }, at: { type: "instant", id: "t1" } },
                { place: { x: 2, y: 0.02, z }, at: { type: "instant", id: "apex" } },
                { place: { x: 0, y: 0.02, z }, at: { type: "instant", id: "t2" } },
                { place: { x: 0, y: 0.02, z }, at: { type: "instant", id: "stop" } },
              ],
              attitude: { type: "free" },
            },
            pace: { type: "keyed" },
          },
        ],
      });
      const excursionBlocked = makeExcursionStaging("excursion-blocked", 2);
      const excursionClear = makeExcursionStaging("excursion-clear", 6);
      assert.ok(compiler.add(excursionBlocked).success && compiler.add(excursionClear).success);
      const excursionBlockedRes = compiler.staging.compile({ staging: "excursion-blocked" });
      assert.equal(excursionBlockedRes.success, false, "Curved excursion with coinciding endpoints must detect apex blocker");
      assert.ok(
        excursionBlockedRes.errors.some((e) => e.kind === "missed" && e.reason.includes("excursionPath") && e.reason.includes("puddle")),
        JSON.stringify(excursionBlockedRes.errors),
      );
      const excursionClearRes = compiler.staging.compile({ staging: "excursion-clear" });
      assert.ok(excursionClearRes.success, JSON.stringify(excursionClearRes.success ? null : excursionClearRes.errors));

      // 17. Same-id moved blocker: a placement that keeps the same entry id across an axis
      //     switch while moving onto the remaining route must be detected, while a clear path passes.
      const slidingGateEnv: IAutoMovieEnvironmentDeclaration = {
        type: "environment",
        id: "sliding-gate-env",
        axes: { gate: ["open", "closed"] },
        choices: { gate: "open" },
        entries: [
          {
            type: "place",
            id: "gate",
            when: { axis: "gate", option: "open" },
            place: { offset: { x: 2, y: 0, z: 6 } },
            content: {
              type: "mass",
              height: 2,
              finish,
              outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 },
            },
          },
          {
            type: "place",
            id: "gate",
            when: { axis: "gate", option: "closed" },
            place: { offset: { x: 2, y: 0, z: 2 } },
            content: {
              type: "mass",
              height: 2,
              finish,
              outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 },
            },
          },
        ],
      };
      const makeGateStaging = (id: string, z: number): IAutoMovieStaging => ({
        type: "staging",
        id,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "stop" },
        bodies: [
          { id: "gateEnv", rig: { type: "reference", target: "environment", id: "sliding-gate-env" }, fixed: true, start: { in: { type: "world" }, place: origin } },
          { id: "walker", rig: { type: "reference", target: "rig", id: "ball" }, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.02, z }, rotation: still } } },
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "closeGate", at: { type: "second", second: 0.5 } },
          { type: "instant", id: "stop", at: { type: "second", second: 2.0 } },
          { type: "set", id: "shutGate", occurrence: ["gateEnv"], axis: "gate", to: "closed", at: { type: "instant", id: "closeGate" } },
          {
            type: "path",
            id: "walkGate",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "stop" } },
            course: {
              type: "points",
              frame: { type: "body", body: "walker" },
              in: { type: "world" },
              points: [
                { place: { x: 0, y: 0.02, z } },
                { place: { x: 4, y: 0.02, z } },
              ],
              attitude: { type: "free" },
            },
            pace: { type: "even", ramp: 0.1 },
          },
        ],
      });
      assert.ok(
        compiler.add(slidingGateEnv).success &&
        compiler.add(makeGateStaging("gate-moved-blocked", 2)).success &&
        compiler.add(makeGateStaging("gate-moved-clear", 10)).success,
      );
      const gateBlockedRes = compiler.staging.compile({ staging: "gate-moved-blocked" });
      assert.equal(gateBlockedRes.success, false, "Same-id moved blocker on remaining route must fail");
      assert.ok(
        gateBlockedRes.errors.some((e) => e.kind === "missed" && e.reason.includes("walkGate") && e.reason.includes("gate")),
        JSON.stringify(gateBlockedRes.errors),
      );
      const gateClearRes = compiler.staging.compile({ staging: "gate-moved-clear" });
      assert.ok(gateClearRes.success, JSON.stringify(gateClearRes.success ? null : gateClearRes.errors));
    } finally {
      compiler.close();
    }
  });

  });

  test("reuses played motion and checked report across exact revert while invalidating on rig or report edits", () => {
    const baseWalkRaw = stageLimbWalk("flat", "plain");
    assert.ok(baseWalkRaw.bodies[1] && baseWalkRaw.bodies[1].rig.type === "rig");
    const makeWalkRig = (hipsHalfY: number): IAutoMovieRig => ({
      ...baseWalkRaw.bodies[1]!.rig as IAutoMovieRig,
      links: (baseWalkRaw.bodies[1]!.rig as IAutoMovieRig).links.map((link) =>
        link.id === "hips"
          ? {
              ...link,
              solids: [
                {
                  id: "torso-box",
                  kind: "box" as const,
                  material: "sole",
                  halfExtents: { x: 0.12, y: hipsHalfY, z: 0.12 },
                  transform: { position: { x: 0, y: 0, z: 0 }, rotation: still },
                },
              ],
            }
          : link,
      ),
    });
    const walkRig: IAutoMovieRig = makeWalkRig(0.12);
    const walkRigEdited: IAutoMovieRig = makeWalkRig(0.15);
    const baseWalk: IAutoMovieStaging = {
      ...baseWalkRaw,
      clearance: { margin: 0.01 },
      bodies: [
        baseWalkRaw.bodies[0]!,
        { ...baseWalkRaw.bodies[1]!, rig: walkRig },
      ],
      statements: baseWalkRaw.statements.map((stmt) =>
        stmt.type === "instant" && stmt.id === "last"
          ? { ...stmt, at: { type: "second" as const, second: 1.5 } }
          : stmt,
      ),
    };
    const withReferencedWalkRig = (
      source: IAutoMovieStaging,
      report?: IAutoMovieStaging["report"],
    ): IAutoMovieStaging => ({
      ...source,
      ...(report !== undefined ? { report } : {}),
      bodies: [
        source.bodies[0]!,
        {
          ...source.bodies[1]!,
          rig: { type: "reference", target: "rig", id: walkRig.id },
        },
      ],
    });
    const mutateLastSwing = (source: IAutoMovieStaging, nextValue: number): IAutoMovieStaging => {
      const parts = JSON.stringify(source).split('"value":0.14');
      assert.equal(parts.length, 4);
      return JSON.parse(
        parts.slice(0, 3).join('"value":0.14') + `"value":${nextValue}` + parts[3],
      ) as IAutoMovieStaging;
    };
    const walkA = withReferencedWalkRig(baseWalk);
    const walkB = withReferencedWalkRig(mutateLastSwing(baseWalk, 0.16));

    const makeObserver = () => {
      const events: { readonly type: string; readonly name: string }[] = [];
      return {
        events,
        observe: ({ type, name }: { readonly type: string; readonly name: string }) => {
          if (type === "execute" || type === "service") events.push({ type, name });
        },
        count: (type: string, name: string): number =>
          events.filter((e) => e.type === type && e.name === name).length,
      };
    };

    // 1. Public `installStaging` path with real clearances, pose solves, base checks & reports:
    //    cold -> edit -> exact revert -> rig invalidation -> report-only edit -> failing revert.
    const shared = AutoMovieCompiler.createSharedStore();
    const obs1 = makeObserver();
    const session1 = createSession({ shared, observe: obs1.observe }, productionServices);
    const view1 = session1.open("");
    const pin1 = session1.pin("");
    try {
      assert.ok(session1.database.submit("", [walkRig, walkA]).success);
      obs1.events.length = 0;
      const cold = view1.staging.compile({ staging: walkA.id });
      assert.ok(cold.success, JSON.stringify(cold.success ? null : cold.errors));
      // Positive controls: ALL four work categories MUST fire on cold compile of the walking workload.
      assert.ok(obs1.count("service", "stagingCompilation.check") > 0, "Cold compile must run base checks");
      assert.ok(obs1.count("service", "stagingCompilation.clearances") > 0, "Cold compile must run clearances");
      assert.ok(obs1.count("execute", "stagingCompilation.pose") > 0, "Cold compile must execute pose solves");
      assert.ok(obs1.count("execute", "stagingCompilation.report") > 0, "Cold compile must execute staging report");

      // Edit A -> B recomputes checks, clearances, poses and report.
      assert.ok(session1.database.submit("", { update: [walkB] }).success);
      obs1.events.length = 0;
      const edited = view1.staging.compile({ staging: walkA.id });
      assert.ok(edited.success, JSON.stringify(edited.success ? null : edited.errors));
      assert.notDeepEqual(edited.value.motion, cold.value.motion);
      assert.ok(obs1.count("service", "stagingCompilation.check") > 0, "Edit must run base checks");
      assert.ok(obs1.count("service", "stagingCompilation.clearances") > 0, "Edit must run clearances");
      assert.ok(obs1.count("execute", "stagingCompilation.pose") > 0, "Edit must execute pose solves");
      assert.ok(obs1.count("execute", "stagingCompilation.report") > 0, "Edit must execute report");

      // Exact revert B -> A reuses playedContent + checkedReportContent with ZERO work in all 4 categories!
      assert.ok(session1.database.submit("", { update: [walkA] }).success);
      obs1.events.length = 0;
      const reverted = view1.staging.compile({ staging: walkA.id });
      assert.deepEqual(reverted, cold);
      assert.equal(obs1.count("service", "stagingCompilation.check"), 0, "Exact revert must run 0 base checks");
      assert.equal(obs1.count("service", "stagingCompilation.clearances"), 0, "Exact revert must run 0 clearances");
      assert.equal(obs1.count("execute", "stagingCompilation.pose"), 0, "Exact revert must execute 0 pose solves");
      assert.equal(obs1.count("execute", "stagingCompilation.report"), 0, "Exact revert must execute 0 reports");

      // Negative control: editing the referenced rig after revert MUST invalidate played & report.
      assert.ok(session1.database.submit("", { update: [walkRigEdited] }).success);
      obs1.events.length = 0;
      const rigEdited = view1.staging.compile({ staging: walkA.id });
      assert.ok(rigEdited.success, JSON.stringify(rigEdited.success ? null : rigEdited.errors));
      assert.ok(obs1.count("service", "stagingCompilation.check") > 0, "Rig edit after revert must run base checks");
      assert.ok(obs1.count("service", "stagingCompilation.clearances") > 0, "Rig edit after revert must run clearances");

      // Negative control: report-only edit invalidates checkedReport while keeping played checks/clearances/poses at 0.
      assert.ok(session1.database.submit("", { update: [withReferencedWalkRig(baseWalk, ["corrections"])] }).success);
      obs1.events.length = 0;
      const reportEdited = view1.staging.compile({ staging: walkA.id });
      assert.ok(reportEdited.success, JSON.stringify(reportEdited.success ? null : reportEdited.errors));
      assert.equal(obs1.count("service", "stagingCompilation.check"), 0, "Report-only edit must not rerun checks");
      assert.equal(obs1.count("service", "stagingCompilation.clearances"), 0, "Report-only edit must not rerun clearances");
      assert.equal(obs1.count("execute", "stagingCompilation.pose"), 0, "Report-only edit must not rerun poses");
      assert.ok(obs1.count("execute", "stagingCompilation.report") > 0, "Report-only edit must execute report");

      // Failed finding-bearing staging exact revert preserves exact ordered errors with 0 check/report work.
      const armRig = createRowRig("revert-arm", ["bend"], { acceleration: 32 });
      const makeFailing = (targetDeg: number): IAutoMovieStaging => ({
        type: "staging",
        id: "revert-failing",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: [
          {
            id: "arm",
            rig: { type: "reference", target: "rig", id: armRig.id },
            fixed: true,
            start: { in: { type: "world" }, place: origin },
          },
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 1 } },
          {
            type: "keys",
            id: "fastTurn",
            body: "arm",
            pace: { type: "eased" },
            keys: [
              { at: { type: "instant", id: "start" }, values: [{ of: "bend", axis: "turn", value: 0, rate: 0 }] },
              { at: { type: "instant", id: "end" }, values: [{ of: "bend", axis: "turn", value: targetDeg, rate: 0 }] },
            ],
          },
        ],
      });
      assert.ok(session1.database.submit("", { add: [armRig, makeFailing(20)] }).success);
      const failCold = view1.staging.compile({ staging: "revert-failing" });
      assert.equal(failCold.success, false, "Prescribed eased turn exceeding acceleration limit must fail");
      assert.ok(session1.database.submit("", { update: [makeFailing(30)] }).success);
      const failEdited = view1.staging.compile({ staging: "revert-failing" });
      assert.equal(failEdited.success, false);
      assert.ok(session1.database.submit("", { update: [makeFailing(20)] }).success);
      obs1.events.length = 0;
      const failReverted = view1.staging.compile({ staging: "revert-failing" });
      assert.deepEqual(failReverted, failCold);
      assert.equal(obs1.count("service", "stagingCompilation.check"), 0, "Failing exact revert must run 0 checks");
      assert.equal(obs1.count("execute", "stagingCompilation.report"), 0, "Failing exact revert must run 0 reports");

      // Hold surviving handles across `close()` and verify complete store disposal (`retained === 0`).
      const survivingLoadReader = view1.staging.prepareLoads({ staging: walkA.id });
      assert.ok(survivingLoadReader.success);
      const preparedMotion = AutoMovieKinematicsMotionPlaying.prepare({ motion: cold.value.motion });
      assert.ok(preparedMotion.success);
      const sampleBeforeClose = preparedMotion.value.read({ second: 1.0, side: "right", rates: true });
      const loadsBeforeClose = survivingLoadReader.value.read({ second: 1.0, side: "right" });
      assert.ok(session1.database.memory().retained > 0);
      session1.database.close();
      assert.equal(session1.database.memory().retained, 0);
      assert.equal(session1.database.store.records.size, 0);
      assert.equal(session1.database.store.beside.size, 0);
      assert.equal(session1.database.store.charges.size, 0);
      assert.deepEqual(preparedMotion.value.read({ second: 1.0, side: "right", rates: true }), sampleBeforeClose);
      assert.deepEqual(survivingLoadReader.value.read({ second: 1.0, side: "right" }), loadsBeforeClose);
      assert.equal(view1.staging.compile({ staging: walkA.id }).success, false);
      assert.equal(pin1.staging.compile({ staging: walkA.id }).success, false);
    } finally {
      session1.database.close();
    }

    // 2. Zero cross-session sharing despite equal keys and a shared `IAutoMovieCompilerSharedStore`.
    const obs2 = makeObserver();
    const session2 = createSession({ shared, observe: obs2.observe }, productionServices);
    try {
      assert.ok(session2.database.submit("", [walkRig, walkA]).success);
      obs2.events.length = 0;
      const cross = session2.open("").staging.compile({ staging: walkA.id });
      assert.ok(cross.success, JSON.stringify(cross.success ? null : cross.errors));
      assert.ok(obs2.count("execute", "stagingCompilation.played") > 0, "Independent session must not share played");
      assert.ok(obs2.count("execute", "stagingCompilation.playedContent") > 0, "Independent session must not share playedContent");
      assert.ok(obs2.count("service", "stagingCompilation.check") > 0, "Independent session must run checks");
      assert.ok(obs2.count("service", "stagingCompilation.clearances") > 0, "Independent session must run clearances");
    } finally {
      session2.database.close();
    }

    // 3. Zero-capacity cache budget prevents unbounded payload retention while keeping exact answers.
    const zeroSession = createSession({ capacity: 0 }, productionServices);
    try {
      assert.ok(zeroSession.database.submit("", [walkRig, walkA]).success);
      const zeroView = zeroSession.open("");
      const zeroA = zeroView.staging.compile({ staging: walkA.id });
      assert.ok(zeroA.success);
      assert.equal(zeroSession.database.memory().retained, 0);
      assert.equal(zeroSession.database.store.beside.size, 0);
      assert.ok(zeroSession.database.submit("", { update: [walkB] }).success);
      assert.ok(zeroView.staging.compile({ staging: walkA.id }).success);
      assert.equal(zeroSession.database.memory().retained, 0);
      assert.equal(zeroSession.database.store.beside.size, 0);
    } finally {
      zeroSession.database.close();
    }

    // 4. `openStagingCompilation` path: exact revert reuse with positive controls, zero cross-session
    //    sharing, and explicit `close()` disposal with surviving handles.
    const inlineA = baseWalk;
    const inlineB = mutateLastSwing(baseWalk, 0.16);
    const openObs1 = makeObserver();
    const db1 = createDatabase({ observe: openObs1.observe });
    const ops1 = AutoMovieCompilerStagingCompilation.open({
      records: AutoMovieCompilerRecording.create({ registry: db1 }),
      rig: () => assert.fail("Inline walk rig should not invoke external rig lookup"),
    });
    try {
      openObs1.events.length = 0;
      const openCold = read(db1, (context) => ops1.compile(context, { staging: inlineA }));
      assert.ok(openCold.success && openCold.value);
      assert.ok(openObs1.count("service", "stagingCompilation.check") > 0);
      assert.ok(openObs1.count("service", "stagingCompilation.clearances") > 0);
      assert.ok(openObs1.count("execute", "stagingCompilation.pose") > 0);
      assert.ok(openObs1.count("execute", "stagingCompilation.report") > 0);

      openObs1.events.length = 0;
      const openEdit = read(db1, (context) => ops1.compile(context, { staging: inlineB }));
      assert.ok(openEdit.success && openEdit.value);
      assert.notDeepEqual(openEdit.value.motion, openCold.value.motion);
      assert.ok(openObs1.count("service", "stagingCompilation.check") > 0);

      openObs1.events.length = 0;
      const openRevert = read(db1, (context) => ops1.compile(context, { staging: inlineA }));
      assert.deepEqual(openRevert, openCold);
      assert.equal(openObs1.count("service", "stagingCompilation.check"), 0);
      assert.equal(openObs1.count("service", "stagingCompilation.clearances"), 0);
      assert.equal(openObs1.count("execute", "stagingCompilation.pose"), 0);
      assert.equal(openObs1.count("execute", "stagingCompilation.report"), 0);

      const openLoads = read(db1, (context) => ops1.prepareLoads(context, { staging: inlineA }));
      assert.ok(openLoads.success && openLoads.value);
      const openReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: openCold.value.motion });
      assert.ok(openReader.success);
      const openBeforeClose = openReader.value.read({ second: 1.0, side: "right", rates: true });
      db1.close();
      assert.equal(db1.memory().retained, 0);
      assert.equal(db1.store.records.size, 0);
      assert.equal(db1.store.beside.size, 0);
      assert.equal(db1.store.charges.size, 0);
      assert.deepEqual(openReader.value.read({ second: 1.0, side: "right", rates: true }), openBeforeClose);
    } finally {
      db1.close();
    }

    const openObs2 = makeObserver();
    const db2 = createDatabase({ observe: openObs2.observe });
    const ops2 = AutoMovieCompilerStagingCompilation.open({
      records: AutoMovieCompilerRecording.create({ registry: db2 }),
      rig: () => assert.fail("Inline walk rig should not invoke external rig lookup"),
    });
    try {
      openObs2.events.length = 0;
      const openCross = read(db2, (context) => ops2.compile(context, { staging: inlineA }));
      assert.ok(openCross.success && openCross.value);
      assert.ok(openObs2.count("execute", "stagingCompilation.played") > 0);
      assert.ok(openObs2.count("service", "stagingCompilation.check") > 0);
      assert.ok(openObs2.count("service", "stagingCompilation.clearances") > 0);
      assert.ok(openObs2.count("execute", "stagingCompilation.pose") > 0);
      assert.ok(openObs2.count("execute", "stagingCompilation.report") > 0);
    } finally {
      db2.close();
    }
  });

  test("reuses inline staging with referenced rig across A, A, B, A edits and invalidates on rig or capacity bounds", (): void => {
    const baseWalk = stageLimbWalk("flat", "walk");
    const actorBody = baseWalk.bodies[1]!;
    const baseRig = actorBody.rig as IAutoMovieRig;
    const walkRig: IAutoMovieRig = { ...baseRig, id: "inline-ref-rig" };
    const makeInline = (
      swingHeight: number,
      extraFloor?: number,
      impossibleGoal?: boolean,
    ): IAutoMovieStaging => {
      const group = baseWalk.statements[2]!;
      assert.equal(group.type, "group");
      const editedStmts = group.statements.map((stmt) => {
        if (stmt.type === "goal" && stmt.id === "swing3" && stmt.aim.type === "frame") {
          return {
            ...stmt,
            ...(impossibleGoal ? { required: true } : {}),
            aim: {
              ...stmt.aim,
              hold: {
                ...stmt.aim.hold,
                y: { type: "held" as const, value: impossibleGoal ? 9.5 : swingHeight },
              },
            },
          };
        }
        return stmt;
      });
      return {
        ...baseWalk,
        id: "inline-ref-walk",
        clearance: { margin: 0.02 },
        bodies: [
          baseWalk.bodies[0]!,
          {
            ...actorBody,
            rig: { type: "reference", target: "rig", id: walkRig.id },
          },
          {
            id: "floor-post",
            fixed: true,
            rig: {
              type: "rig",
              id: "floor-post-rig",
              materials: [{ id: "surface", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
              links: [
                {
                  id: "post",
                  mass: null,
                  solids: [
                    {
                      id: "box",
                      kind: "box",
                      material: "surface",
                      halfExtents: { x: 0.2, y: 0.2, z: 0.2 },
                      transform: {
                        position: { x: 0, y: 0, z: 0 },
                        rotation: { x: 0, y: 0, z: 0, w: 1 },
                      },
                    },
                  ],
                },
              ],
            },
            start: {
              in: { type: "world" },
              place: {
                position: { x: extraFloor ?? 1.0, y: 0.2, z: 0.8 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          },
        ],
        statements: [baseWalk.statements[0]!, baseWalk.statements[1]!, { ...group, statements: editedStmts }],
      };
    };

    const events: { readonly type: string; readonly name: string }[] = [];
    const count = (type: string, name: string): number =>
      events.filter((e) => e.type === type && e.name === name).length;

    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        events.push({ type, name });
      },
    });
    let savedReader!: NonNullable<ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"]>;
    let savedSample!: ReturnType<typeof savedReader.read>;
    try {
      assert.ok(compiler.replace([walkRig]).success);

      // 1. Cold inline A with referenced rig.
      events.length = 0;
      const coldA = compiler.staging.compile({ staging: makeInline(0.14) });
      assert.ok(coldA.success, JSON.stringify(coldA.success ? null : coldA.errors));
      assert.ok(count("service", "stagingCompilation.check") > 0);
      assert.ok(count("service", "stagingCompilation.clearances") > 0);
      assert.ok(count("execute", "stagingCompilation.pose") > 0);
      assert.ok(count("execute", "stagingCompilation.report") > 0);

      const prepA = AutoMovieKinematicsMotionPlaying.prepare({ motion: coldA.value.motion });
      assert.ok(prepA.success);
      savedReader = prepA.value;
      savedSample = structuredClone(savedReader.read({ second: 1.0, side: "right", rates: true }));

      // 2. Warm newly allocated equal inline A: zero checks, clearances, poses, reports, or evictions.
      events.length = 0;
      const warmA = compiler.staging.compile({ staging: makeInline(0.14) });
      assert.deepEqual(warmA, coldA);
      assert.equal(count("service", "stagingCompilation.check"), 0);
      assert.equal(count("service", "stagingCompilation.clearances"), 0);
      assert.equal(count("execute", "stagingCompilation.pose"), 0);
      assert.equal(count("execute", "stagingCompilation.report"), 0);
      assert.equal(count("evict", "stagingCompilation.playedContent"), 0);

      // 3. Edited inline B recomputes and matches a fresh session identically.
      events.length = 0;
      const editB = compiler.staging.compile({ staging: makeInline(0.17) });
      assert.ok(editB.success);
      assert.notDeepEqual(editB.value.motion, coldA.value.motion);
      assert.ok(count("service", "stagingCompilation.check") > 0);
      assert.ok(count("execute", "stagingCompilation.pose") > 0);
      using freshB = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(freshB.replace([walkRig]).success);
      assert.deepEqual(editB, freshB.staging.compile({ staging: makeInline(0.17) }));

      // 4. Exact revert with newly allocated equal inline A reuses playedContent + checkedReportContent with 0 work.
      events.length = 0;
      const revertA = compiler.staging.compile({ staging: makeInline(0.14) });
      assert.deepEqual(revertA, coldA);
      assert.equal(count("service", "stagingCompilation.check"), 0);
      assert.equal(count("service", "stagingCompilation.clearances"), 0);
      assert.equal(count("execute", "stagingCompilation.pose"), 0);
      assert.equal(count("execute", "stagingCompilation.report"), 0);
      assert.deepEqual(savedReader.read({ second: 1.0, side: "right", rates: true }), savedSample);

      // 5. Findings-bearing A also reuses cleanly across A -> B -> A with identical ordered findings.
      events.length = 0;
      const faultyA1 = compiler.staging.compile({ staging: makeInline(0.14, 1.0, true) });
      assert.ok(faultyA1.value !== null);
      const faultyFindings1 = faultyA1.success ? [] : faultyA1.errors;
      assert.ok(faultyFindings1.length > 0, "impossible 9.5 m swing must report findings");
      assert.ok(compiler.staging.compile({ staging: makeInline(0.17, 1.0, false) }).success);
      events.length = 0;
      const faultyA2 = compiler.staging.compile({ staging: makeInline(0.14, 1.0, true) });
      assert.deepEqual(faultyA2, faultyA1);
      assert.equal(count("service", "stagingCompilation.check"), 0);
      assert.equal(count("service", "stagingCompilation.clearances"), 0);
      assert.equal(count("execute", "stagingCompilation.pose"), 0);

      // 6. Negative rig dependency invalidation: editing the referenced rig invalidates inline A.
      const shiftedRig: IAutoMovieRig = {
        ...walkRig,
        links: walkRig.links.map((l) =>
          l.id === "body" && l.mass
            ? { ...l, mass: { ...l.mass, mass: l.mass.mass + 2 } }
            : l,
        ),
      };
      assert.ok(compiler.update(shiftedRig).success);
      events.length = 0;
      const afterRigEdit = compiler.staging.compile({ staging: makeInline(0.14) });
      assert.ok(afterRigEdit.success);
      assert.ok(count("service", "stagingCompilation.check") > 0);
      using freshShifted = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(freshShifted.replace([shiftedRig]).success);
      assert.deepEqual(afterRigEdit, freshShifted.staging.compile({ staging: makeInline(0.14) }));
    } finally {
      compiler.close();
    }
    // Held reader stays intact after close.
    assert.deepEqual(savedReader.read({ second: 1.0, side: "right", rates: true }), savedSample);

    // 7. Tiny capacity control (capacity: 0) evicts rather than falsely claiming zero work, matching fresh results.
    const tinyEvents: { readonly type: string; readonly name: string }[] = [];
    using tiny = new AutoMovieCompiler({
      capacity: 0,
      observe({ type, name }) {
        tinyEvents.push({ type, name });
      },
    });
    assert.ok(tiny.replace([walkRig]).success);
    const tinyA1 = tiny.staging.compile({ staging: makeInline(0.14) });
    assert.ok(tinyA1.success);
    tinyEvents.length = 0;
    const tinyA2 = tiny.staging.compile({ staging: makeInline(0.14) });
    assert.deepEqual(tinyA2, tinyA1);
    assert.ok(
      tinyEvents.some((e) => e.type === "service" && e.name === "stagingCompilation.check"),
      "capacity: 0 must recompute rather than silently retaining evicted records",
    );
  });
});

test.each(["live", "pinned", "released"])("staging.keep guards the %s generation through publication", async (mode) => {
  const identity = () => ({
    productionDigest: "scene", compilerDigest: "motion", runtime: "node", platform: "win32", architecture: "x64",
  });
  using compiler = new AutoMovieCompiler({ identity });
  const source = falls("generation");
  const changed = { ...source, gravity: { x: 0, y: -5, z: 0 } };
  const request = { staging: source.id };
  assert.ok(compiler.replace([ball, source]).success);
  const before = compiler.staging.compile(request);
  assert.ok(before.success);
  const pin = compiler.pin();
  const storage = createStorage();
  const decisions: boolean[] = [];
  const api = mode === "live" ? compiler.staging : pin.staging;
  try {
    const kept = await api.keep(request, {
      read: storage.read,
      async store(write) {
        assert.ok(write.current);
        decisions.push(write.current());
        assert.ok(compiler.update(changed).success);
        if (mode === "released") pin.release();
        decisions.push(write.current());
        if (!write.current()) return false;
        return storage.store(write);
      },
    });
    assert.deepEqual(decisions, [true, mode === "pinned"]);
    assert.equal(storage.objects.size, Number(mode === "pinned"));
    if (mode === "pinned") {
      assert.ok(kept.success);
      assert.deepEqual(kept.value.compilation, before.value);
    } else {
      assert.ok(!kept.success);
      assert.deepEqual(kept.errors.map(({ kind }) => kind), ["stale"]);
      assert.ok(!kept.warnings?.some(({ kind }) => kind === "storage"));
    }
    const current = await compiler.staging.keep(request, storage);
    assert.ok(current.success);
    assert.notEqual(current.value.compilation.motion.digest, before.value.motion.digest);
    using fresh = new AutoMovieCompiler({ identity });
    assert.ok(fresh.replace([ball, changed]).success);
    const restored = await fresh.staging.keep(request, storage);
    assert.ok(restored.success);
    assert.equal(restored.value.type, "restored");
    assert.deepEqual(restored.value.compilation, current.value.compilation);
  } finally {
    if (mode !== "released") pin.release();
  }
});

test.each(["read", "store"])("staging.keep refuses a digest-only change during %s and can retry", async (phase) => {
  let digest = "one";
  const identity = () => ({
    productionDigest: digest, compilerDigest: "compiler", runtime: "node", platform: "win32", architecture: "x64",
  });
  using compiler = new AutoMovieCompiler({ identity });
  const source = falls("digest");
  assert.ok(compiler.replace([ball, source]).success);
  const request = { staging: source.id };
  const storage = createStorage();
  const calls: string[] = [];
  const stale = await compiler.staging.keep(request, {
    async read() {
      calls.push("read");
      if (phase === "read") digest = "two";
      return null;
    },
    async store(write) {
      calls.push("store");
      assert.ok(write.current?.());
      digest = "two";
      assert.equal(write.current?.(), false);
      digest = "one";
      assert.equal(write.current?.(), false);
      return false;
    },
  });
  assert.ok(!stale.success);
  assert.deepEqual(stale.errors.map(({ kind }) => kind), ["stale"]);
  assert.deepEqual(calls, phase === "read" ? ["read"] : ["read", "store"]);
  assert.ok(!stale.warnings?.some(({ kind }) => kind === "storage"));
  const retry = await compiler.staging.keep(request, storage);
  assert.ok(retry.success);
  assert.equal(retry.value.type, "rebuilt");
  const direct = compiler.staging.compile(request);
  assert.ok(direct.success);
  assert.deepEqual(retry.value.compilation, direct.value);
});
