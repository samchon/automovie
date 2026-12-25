import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsStagingOpening,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerRigReading } from "../../services/AutoMovieCompilerRigReading";
import { createDatabase } from "../records/createDatabase";
import { createSession } from "../session/createSession";
import { productionServices } from "../session/productionServices";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { read } from "../test/read";
import { createCartRig } from "../test/trial/createCartRig";
import { pruneStagingForDemand } from "./pruneStagingForDemand";
import { registerPasses } from "./registerPasses";
import { resolveDemand } from "./resolveDemand";
import { stagingNeedsDrawn } from "./stagingNeedsDrawn";

const still = { x: 0, y: 0, z: 0, w: 1 };

const crate: IAutoMovieModelDeclaration = {
  type: "model",
  id: "crate",
  name: "Crate",
  draw: { family: "crate", units: {} },
  physics: { material: "wood" },
  parts: [{ id: "block", mass: 2, shape: { type: "box", width: 0.2, height: 0.4, depth: 0.6 } }],
  connections: [{ parent: { part: null, offset: { y: 1 } }, child: { part: "block" } }],
};

const ball: IAutoMovieRig = {
  type: "rig",
  id: "ball",
  links: [{
    id: "ball",
    mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } },
    solids: [],
  }],
};

const falls = (id: string, endSecond: number = 4): IAutoMovieStaging => ({
  type: "staging",
  id,
  tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
  gravity: { x: 0, y: -9.81, z: 0 },
  clearance: null,
  end: { type: "instant", id: "stop" },
  bodies: [{
    id: "ball",
    rig: { type: "reference", target: "rig", id: "ball" },
    start: { in: { type: "world" }, place: { position: { x: 0, y: 5, z: 0 }, rotation: still } },
  }],
  statements: [{ type: "instant", id: "stop", at: { type: "second", second: endSecond } }],
});

describe("Demand-driven pruning, lazy report, lazy drawn and prepared loads", (): void => {
  test("staging.motion and prepareLoads skip reportStaging and match loads() while sharing one played motion with lazy staging.report", (): void => {
    const executed: string[] = [];
    const takeExecuted = (): string[] => executed.splice(0);
    const compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      assert.ok(compiler.replace([createBarrierStaging({ angle: 40, end: 4 })]).success);

      // Motion-only compile skips reportStaging and ephemeral check/clearance recording.
      const motion = compiler.staging.motion({ staging: "barrier" });
      assert.ok(motion.success);
      const motionRuns = takeExecuted();
      assert.ok(!motionRuns.includes("stagingCompilation.report"));
      assert.ok(!motionRuns.includes("stagingCompilation.check"));
      assert.ok(!motionRuns.includes("stagingCompilation.clearances"));
      assert.ok(!motionRuns.includes("stagingCompilation.pose"));
      assert.ok(!motionRuns.includes("stagingCompilation.approach"));

      // Prepared load reader reuses the played motion without re-solving or reporting.
      const prepared = compiler.staging.prepareLoads({ staging: "barrier" });
      assert.ok(prepared.success);
      const prepareRuns = takeExecuted();
      assert.ok(!prepareRuns.includes("stagingCompilation.played"));
      assert.ok(!prepareRuns.includes("stagingCompilation.report"));

      const at0 = prepared.value.read({ second: 0.5, side: "right" });
      const at1 = prepared.value.read({ second: 1.5, side: "right" });
      assert.ok(Array.isArray(at0) && Array.isArray(at1));
      assert.deepEqual(takeExecuted(), []);

      // Repeated direct loads() timestamps match prepared reader output and reuse cached reader.
      const direct0 = compiler.staging.loads({ staging: "barrier", second: 0.5, side: "right" });
      const direct1 = compiler.staging.loads({ staging: "barrier", second: 1.5, side: "right" });
      assert.ok(direct0.success && direct1.success);
      assert.deepEqual(direct0.value, at0);
      assert.deepEqual(direct1.value, at1);
      const loadRuns = takeExecuted();
      assert.ok(!loadRuns.includes("stagingCompilation.played"));
      assert.ok(!loadRuns.includes("stagingCompilation.report"));

      // Lazy staging.report now computes the report while reusing the already-played motion.
      const report = compiler.staging.report({ staging: "barrier" });
      assert.ok(report.success);
      assert.equal(report.value.motion, motion.value.digest);
      const reportRuns = takeExecuted();
      assert.ok(reportRuns.includes("stagingCompilation.report"));
      assert.ok(!reportRuns.includes("stagingCompilation.played"));

      // Non-empty load-bearing staging: prepareLoads and loads() match actual forces
      // and reuse one played motion without running reportStaging.
      const blockRig = (id: string, size: number): IAutoMovieRig => ({
        type: "rig",
        id,
        materials: [{ id: "wood", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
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
        type: "staging",
        id: "carries-loads",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: at("stop"),
        bodies: [
          { id: "below", rig: blockRig("below", 0.5), fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
          { id: "above", rig: blockRig("above", 0.1), start: { in: { type: "body", body: "below", frame: "over" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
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
      assert.ok(compiler.replace([carries]).success);
      takeExecuted();
      const carriedReader = compiler.staging.prepareLoads({ staging: "carries-loads" });
      assert.ok(carriedReader.success);
      const carriedPrepareRuns = takeExecuted();
      assert.ok(carriedPrepareRuns.includes("stagingCompilation.played"));
      assert.ok(!carriedPrepareRuns.includes("stagingCompilation.report"));

      const loadedAt1 = carriedReader.value.read({ second: 1, side: "right" });
      const loadedAt5 = carriedReader.value.read({ second: 5, side: "right" });
      assert.equal(loadedAt1.length, 1);
      assert.ok(loadedAt1[0]?.type === "loaded");
      assert.ok(Math.abs(loadedAt1[0].force.y - 2 * 9.81) < 0.02);
      assert.deepEqual(loadedAt5, [null]);
      assert.deepEqual(takeExecuted(), []);

      const directLoaded = compiler.staging.loads({ staging: "carries-loads", second: 1, side: "right" });
      assert.ok(directLoaded.success);
      assert.deepEqual(directLoaded.value, loadedAt1);
      const directLoadedRuns = takeExecuted();
      assert.ok(!directLoadedRuns.includes("stagingCompilation.played"));
      assert.ok(!directLoadedRuns.includes("stagingCompilation.report"));
    } finally {
      compiler.close();
    }
  });

  test("demand.horizon produces a full checked motion with digest and pose parity over the overlap", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.replace([ball, falls("falls", 4)]).success);
      const full = compiler.staging.motion({ staging: "falls" });
      const capped = compiler.staging.motion({
        staging: "falls",
        demand: { horizon: 1.5 },
      });
      assert.ok(full.success && capped.success);
      assert.equal(capped.value.interval.start, 0);
      assert.equal(capped.value.interval.end, 1.5);
      assert.ok(capped.value.digest.length > 0);
      const fullPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: full.value });
      const cappedPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: capped.value });
      assert.ok(fullPlayer.success && cappedPlayer.success);
      assert.deepEqual(
        cappedPlayer.value.read({ second: 1.0 }).bodies,
        fullPlayer.value.read({ second: 1.0 }).bodies,
      );
    } finally {
      compiler.close();
    }
  });

  test("demand.outputs and demand.tolerance prune unread bodies and never narrow below declared tolerance", (): void => {
    const at = (id: string): { readonly type: "instant"; readonly id: string } => ({
      type: "instant",
      id,
    });
    const barrierRig = createBarrierStaging().bodies[1]!.rig;
    const twoBarriers: IAutoMovieStaging = {
      type: "staging",
      id: "two-barriers",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: at("stop"),
      bodies: [
        {
          id: "first",
          rig: barrierRig,
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
        },
        {
          id: "second",
          rig: barrierRig,
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 4, y: 0, z: 0 }, rotation: still } },
        },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "mid", at: { type: "second", second: 1 } },
        { type: "instant", id: "stop", at: { type: "second", second: 2 } },
        {
          type: "base",
          id: "hold-first",
          body: "first",
          during: { type: "interval", from: at("start"), to: at("stop") },
          pace: { type: "eased" },
          keys: [
            { at: at("start"), values: [{ of: "hinge", axis: "lift", value: 0 }] },
            { at: at("stop"), values: [{ of: "hinge", axis: "lift", value: 0 }] },
          ],
        },
        {
          type: "base",
          id: "hold-second",
          body: "second",
          during: { type: "interval", from: at("start"), to: at("stop") },
          pace: { type: "eased" },
          keys: [
            { at: at("start"), values: [{ of: "hinge", axis: "lift", value: 0 }] },
            { at: at("stop"), values: [{ of: "hinge", axis: "lift", value: 0 }] },
          ],
        },
        {
          type: "goal",
          id: "lift-first",
          when: { type: "moment", at: at("mid") },
          aim: {
            type: "measure",
            measure: { type: "coordinate", coordinate: { body: "first", of: "hinge", axis: "lift" } },
            within: { least: 45, most: 45 },
          },
        },
        {
          type: "goal",
          id: "lift-second",
          when: { type: "moment", at: at("mid") },
          aim: {
            type: "measure",
            measure: { type: "coordinate", coordinate: { body: "second", of: "hinge", axis: "lift" } },
            within: { least: 45, most: 45 },
          },
        },
      ],
    };
    const relaxed = resolveDemand({
      tolerance: { distance: 0.01, angle: 0.01, time: 0.005 },
    }).applyToStaging(twoBarriers);
    assert.deepEqual(relaxed.tolerance, { distance: 0.01, angle: 0.1, time: 0.005 });

    // Verify demand tracing keeps only demanded body 0 ("first") and omits unread body 1 ("second").
    const db = createDatabase();
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      const traced = read(db, (context) => {
        const opened = AutoMovieKinematicsStagingOpening.read({
          passes: register(context),
          staging: twoBarriers,
          rig: () => { throw new Error("inline rigs only"); },
        });
        assert.ok(opened.success);
        return resolveDemand({ outputs: [{ body: "first" }] }).trace(
          opened.value.staging,
          opened.value.reads,
        );
      });
      assert.ok(traced !== null);
      const neededBodies = new Set(traced.unknowns.map(({ unknown }) => unknown.body));
      assert.ok(neededBodies.has(0));
      assert.ok(!neededBodies.has(1));
    } finally {
      db.close();
    }

    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.replace([twoBarriers]).success);
      const full = compiler.staging.motion({ staging: "two-barriers" });
      const narrowed = compiler.staging.motion({
        staging: "two-barriers",
        demand: { outputs: [{ body: "first" }], tolerance: { distance: 0.01 } },
      });
      assert.ok(full.success && narrowed.success);
      assert.ok(narrowed.value.digest.length > 0);
      const fullPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: full.value });
      const narrowedPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: narrowed.value });
      assert.ok(fullPlayer.success && narrowedPlayer.success);
      const fullAt1 = fullPlayer.value.read({ second: 1 });
      const narrowedAt1 = narrowedPlayer.value.read({ second: 1 });
      assert.ok(fullAt1.bodies[0]?.type === "present" && narrowedAt1.bodies[0]?.type === "present");
      assert.ok(fullAt1.bodies[1]?.type === "present" && narrowedAt1.bodies[1]?.type === "present");
      // Demanded body "first" preserves its 45 deg goal; unread body "second" has its joint curve pruned to rest (0 deg).
      assert.ok(Math.abs(narrowedAt1.bodies[0].values[0]! - 45) <= 0.2);
      assert.ok(Math.abs(fullAt1.bodies[1].values[0]! - 45) <= 0.2);
      assert.equal(narrowedAt1.bodies[1].values[0], 0);

      // With `report: false` and `outputs`, completely uncoupled unread bodies are pruned before staging opening.
      const prunedMotion = compiler.staging.motion({
        staging: "two-barriers",
        demand: { outputs: [{ body: "second" }], report: false },
      });
      assert.ok(prunedMotion.success);
      assert.deepEqual(
        prunedMotion.value.bodies.map((body) => body.id),
        ["second"],
      );
      const prunedPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: prunedMotion.value });
      assert.ok(prunedPlayer.success);
      const prunedAt1 = prunedPlayer.value.read({ second: 1 });
      assert.ok(prunedAt1.bodies[0]?.type === "present");
      assert.ok(Math.abs(prunedAt1.bodies[0].values[0]! - 45) <= 0.2);
    } finally {
      compiler.close();
    }
  });

  test("pruneStagingForDemand retains bodies coupled via onto, goal.roots, body.layers and named statement refs", (): void => {
    const at = (id: string): { readonly type: "instant"; readonly id: string } => ({
      type: "instant",
      id,
    });
    const baseStaging = (
      bodies: IAutoMovieStaging["bodies"],
      statements: IAutoMovieStaging["statements"],
    ): IAutoMovieStaging => ({
      type: "staging",
      id: "coupled-prune",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: at("stop"),
      bodies,
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "stop", at: { type: "second", second: 2 } },
        ...statements,
      ],
    });
    const bodyOf = (
      id: string,
      extra?: Partial<IAutoMovieStaging["bodies"][number]>,
    ): IAutoMovieStaging["bodies"][number] => ({
      id,
      rig: ball,
      fixed: true,
      start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
      ...extra,
    });
    const demandA = { outputs: [{ body: "a" }], report: false } as const;

    // 1. Projected frame `onto` retains ground `b` while dropping uncoupled `c`.
    const projected = pruneStagingForDemand(
      baseStaging(
        [bodyOf("a"), bodyOf("b"), bodyOf("c")],
        [{
          type: "goal",
          id: "land",
          when: { type: "moment", at: at("stop") },
          aim: {
            type: "frame",
            frame: { type: "body", body: "a" },
            in: {
              type: "projected",
              from: { type: "body", body: "a" },
              direction: { x: 0, y: -1, z: 0 },
              onto: ["b"],
            },
            hold: {},
          },
        }],
      ),
      demandA,
    );
    assert.deepEqual(projected.staging.bodies.map((b) => b.id), ["a", "b"]);

    // 2. `goal.roots` retains `b` while dropping uncoupled `c`.
    const withRoots = pruneStagingForDemand(
      baseStaging(
        [bodyOf("a"), bodyOf("b"), bodyOf("c")],
        [{
          type: "goal",
          id: "shift",
          when: { type: "moment", at: at("stop") },
          roots: ["b"],
          aim: {
            type: "frame",
            frame: { type: "body", body: "a" },
            in: { type: "world" },
            hold: {},
          },
        }],
      ),
      demandA,
    );
    assert.deepEqual(withRoots.staging.bodies.map((b) => b.id), ["a", "b"]);

    // 3. `body.layers.{by,lays}` retains `tool` and `hopper` while dropping uncoupled `c`.
    const withLayers = pruneStagingForDemand(
      baseStaging(
        [
          bodyOf("a", {
            layers: [{
              id: "dust",
              on: "ball",
              material: {
                id: "sand",
                name: "sand",
                baseColor: { r: 0.7, g: 0.6, b: 0.4, a: 1, hex: null },
                metallic: 0,
                roughness: 0.9,
                emissive: null,
                opacity: 1,
                baseColorTexture: null,
              },
              repose: 30,
              by: [{ body: "tool" }],
              lays: [{
                during: { type: "interval", from: at("start"), to: at("stop") },
                at: { type: "body", body: "nozzle" },
                radius: 0.1,
                volume: 0.01,
                of: { body: "hopper", layer: "supply" },
              }],
            }],
          }),
          bodyOf("tool"),
          bodyOf("nozzle"),
          bodyOf("hopper"),
          bodyOf("c"),
        ],
        [],
      ),
      demandA,
    );
    assert.deepEqual(
      withLayers.staging.bodies.map((b) => b.id),
      ["a", "tool", "nozzle", "hopper"],
    );

    // 4. Named relation reference (`measure.load.relation`) transitively retains `b` and `c` while dropping `d`.
    const namedRel = pruneStagingForDemand(
      baseStaging(
        [bodyOf("a"), bodyOf("b"), bodyOf("c"), bodyOf("d")],
        [
          {
            type: "relation",
            id: "holdsBC",
            during: { type: "interval", from: at("start"), to: at("stop") },
            meet: "frames",
            a: { type: "body", body: "b" },
            b: { type: "body", body: "c" },
            hold: {},
          },
          {
            type: "addition",
            id: "react",
            during: { type: "interval", from: at("start"), to: at("stop") },
            on: [{
              type: "frame",
              frame: { type: "body", body: "a" },
              in: { type: "world" },
              move: { x: 0, y: 1, z: 0 },
            }],
            law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] },
            follows: {
              measure: { type: "load", relation: "holdsBC", part: "normal" },
              factors: [{ at: 0, factor: 1 }],
            },
            ramp: 0,
          },
        ],
      ),
      demandA,
    );
    assert.deepEqual(namedRel.staging.bodies.map((b) => b.id), ["a", "b", "c"]);

    // 5. Unresolved statement ref falls back safely to unpruned staging.
    const unresolved = pruneStagingForDemand(
      baseStaging(
        [bodyOf("a"), bodyOf("b")],
        [{
          type: "manner",
          id: "style",
          body: "a",
          during: { type: "interval", from: at("start"), to: at("stop") },
          of: ["missing-statement"],
        }],
      ),
      demandA,
    );
    assert.equal(unresolved.bodyIndices, null);
    assert.deepEqual(unresolved.staging.bodies.map((b) => b.id), ["a", "b"]);

    // 6. Worn/wearer coupling retains wearer `person` when dressing `coat` is requested.
    const withWorn = pruneStagingForDemand(
      baseStaging(
        [
          bodyOf("coat", { rig: { type: "reference", target: "model", id: "coat-model" } }),
          bodyOf("person", { rig: { type: "reference", target: "model", id: "person-model" } }),
          bodyOf("other"),
        ],
        [],
      ),
      { outputs: [{ body: "coat" }], report: false },
      (dressing, wearer) => dressing.id === "coat-model" && wearer.id === "person-model",
    );
    assert.deepEqual(withWorn.staging.bodies.map((b) => b.id), ["coat", "person"]);

    // 7. Open or dynamic `staging.end` falls back safely to unpruned staging because
    // `boundMoments` constrains `staging.end >=` every ordinary moment across all bodies.
    const dynamicEndStaging: IAutoMovieStaging = {
      type: "staging",
      id: "dynamic-end",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: at("done"),
      bodies: [bodyOf("a"), bodyOf("b"), bodyOf("c")],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "mid", at: { type: "second", second: 1 } },
        {
          type: "instant",
          id: "done",
          bounds: [{ after: { type: "edge", statement: "moveB", side: "end" }, least: 0 }],
        },
        {
          type: "path",
          id: "moveB",
          during: { type: "interval", from: at("start"), to: at("mid") },
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: { type: "body", body: "b" },
            in: { type: "world" },
            points: [{ place: { x: 1, y: 0, z: 0 } }],
            attitude: { type: "free" },
          },
        },
        {
          type: "path",
          id: "moveC",
          during: { type: "interval", from: at("start"), to: at("mid") },
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: { type: "body", body: "c" },
            in: { type: "world" },
            points: [{ place: { x: 2, y: 0, z: 0 } }],
            attitude: { type: "free" },
          },
        },
      ],
    };
    const withDynamicEnd = pruneStagingForDemand(dynamicEndStaging, demandA);
    assert.equal(withDynamicEnd.bodyIndices, null);
    assert.deepEqual(withDynamicEnd.staging.bodies.map((b) => b.id), ["a", "b", "c"]);

    // 7b. Open `staging.end` (omitted) with `a` ending at 1s and `b` ending at 5s must not prune `b`.
    const openEndStaging: IAutoMovieStaging = {
      type: "staging",
      id: "open-end",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      bodies: [bodyOf("a"), bodyOf("b")],
      statements: [
        { type: "instant", id: "t0", at: { type: "second", second: 0 } },
        { type: "instant", id: "t1", at: { type: "second", second: 1 } },
        { type: "instant", id: "t5", at: { type: "second", second: 5 } },
        {
          type: "path",
          id: "moveA",
          during: { type: "interval", from: at("t0"), to: at("t1") },
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: { type: "body", body: "a" },
            in: { type: "world" },
            points: [{ place: { x: 1, y: 0, z: 0 } }],
            attitude: { type: "free" },
          },
        },
        {
          type: "path",
          id: "moveB",
          during: { type: "interval", from: at("t0"), to: at("t5") },
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: { type: "body", body: "b" },
            in: { type: "world" },
            points: [{ place: { x: 2, y: 0, z: 0 } }],
            attitude: { type: "free" },
          },
        },
      ],
    };
    const withOpenEnd = pruneStagingForDemand(openEndStaging, demandA);
    assert.equal(withOpenEnd.bodyIndices, null);
    assert.deepEqual(withOpenEnd.staging.bodies.map((b) => b.id), ["a", "b"]);

    // 8. With a fixed `staging.end`, `body.exists` naming a dynamic instant bounded by `b` retains `b` and `done`, while dropping `c`.
    const withDynamicExists = pruneStagingForDemand(
      {
        ...dynamicEndStaging,
        end: at("mid"),
        bodies: [
          bodyOf("a", { exists: { type: "interval", from: at("start"), to: at("done") } }),
          bodyOf("b"),
          bodyOf("c"),
        ],
      },
      demandA,
    );
    assert.deepEqual(withDynamicExists.staging.bodies.map((b) => b.id), ["a", "b"]);
    assert.ok(withDynamicExists.staging.statements.some((s) => s.id === "done"));

    // 9. Scoped instant path (`"grp/stop"`) falls back safely to unpruned staging.
    const withScopedEnd = pruneStagingForDemand(
      {
        ...baseStaging([bodyOf("a"), bodyOf("b")], [
          {
            type: "group",
            id: "grp",
            statements: [{ type: "instant", id: "stop", at: { type: "second", second: 2 } }],
          },
        ]),
        end: at("grp/stop"),
      },
      demandA,
    );
    assert.equal(withScopedEnd.bodyIndices, null);
  });

  test("an unaltered path body stays met in reportPlayed even when another body is corrected", (): void => {
    const at = (id: string): { readonly type: "instant"; readonly id: string } => ({
      type: "instant",
      id,
    });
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
    const compiler = new AutoMovieCompiler();
    try {
      const compiled = compiler.staging.compile({ staging: mixed });
      assert.ok(compiled.success);
      const slideReport = compiled.value.report.statements.find(
        ({ statement }) => statement.path[0] === "slide",
      );
      assert.ok(slideReport !== undefined);
      assert.ok(
        slideReport.answers.length > 0 &&
          slideReport.answers.every(({ outcome }) => outcome.type === "met"),
      );
      // Confirm "hinged" actually received a correction from its 0 deg base to 45 deg
      // (exercising the `!isLaid && !needsLaid` path branch) and "mover" reached x = 1.
      const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: compiled.value.motion });
      assert.ok(player.success);
      const midSample = player.value.read({ second: 1 });
      const endSample = player.value.read({ second: 2, side: "left" });
      assert.ok(midSample.bodies[1]?.type === "present");
      assert.ok(Math.abs(midSample.bodies[1].values[0]! - 45) <= 0.2);
      assert.ok(endSample.bodies[0]?.type === "present");
      assert.ok(Math.abs(endSample.bodies[0].frames[0]! - 1) <= 0.005);
    } finally {
      compiler.close();
    }
  });

  test("rigReading.drawn is skipped when options.drawn is false and stagingNeedsDrawn detects clearance reads", (): void => {
    const made: string[] = [];
    const session = createSession({}, productionServices);
    try {
      const records = AutoMovieCompilerRecording.create({ registry: session.database });
      const readRig = AutoMovieCompilerRigReading.install({
        records: {
          record: (definition) => records.record({
            ...definition,
            compute(context, input) {
              made.push(definition.name);
              return definition.compute(context, input);
            },
          }),
        },
      });
      assert.ok(session.database.submit("", [crate]).success);
      const withoutDrawn = session.open("").run({}, (context) => ({
        success: true,
        value: readRig(context, { type: "reference", target: "model", id: "crate" }, { drawn: false }),
      }));
      assert.ok(withoutDrawn.success && withoutDrawn.value.success);
      assert.equal(withoutDrawn.value.value.links[0]!.drawn, undefined);
      assert.ok(!made.includes("rigReading.drawn"));

      const withDrawn = session.open("").run({}, (context) => ({
        success: true,
        value: readRig(context, { type: "reference", target: "model", id: "crate" }, { drawn: true }),
      }));
      assert.ok(withDrawn.success && withDrawn.value.success);
      assert.ok(typeof withDrawn.value.value.links[0]!.drawn === "number");
      assert.ok(made.includes("rigReading.drawn"));
    } finally {
      session.database.close();
    }

    const base = falls("plain");
    assert.equal(stagingNeedsDrawn(base), false);
    assert.equal(
      stagingNeedsDrawn({ ...base, clearance: { margin: 0.01 } }),
      true,
    );
    assert.equal(
      stagingNeedsDrawn({
        ...base,
        statements: [
          ...base.statements,
          {
            type: "group",
            id: "nested",
            statements: [{
              type: "meeting",
              id: "keep-apart",
              during: { type: "interval", from: { type: "instant", id: "stop" }, to: { type: "instant", id: "stop" } },
              a: { bodies: ["ball"] },
              b: { bodies: ["ball"] },
              law: { type: "clear", margin: 0.02 },
            }],
          },
        ],
      }),
      true,
    );
  });

  test("canonical rig admission and surface BVH caches share across keep masks without colliding mended and valid rigs", (): void => {
    const executed: string[] = [];
    const db = createDatabase({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      const cart = createCartRig("cart", [{ id: "rear" }, { id: "front" }]);
      const coupledValid: IAutoMovieRig = {
        type: "rig",
        id: "gears",
        links: [
          { id: "root", mass: null, solids: [] },
          { id: "lead", mass: null, solids: [] },
          { id: "follow", mass: { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } }, solids: [] },
        ],
        joints: [
          {
            id: "jLead",
            parent: "root",
            child: "lead",
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: still },
            motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -45, most: 45 }, rest: 0 }] },
          },
          {
            id: "jFollow",
            parent: "lead",
            child: "follow",
            frame: { position: { x: 1, y: 0, z: 0 }, rotation: still },
            motion: { type: "axes", axes: [{ id: "b", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }] },
          },
        ],
        couplings: [{
          type: "sum",
          id: "c",
          range: { least: 0, most: 0 },
          terms: [
            { coordinate: { of: "jLead", axis: "a" }, factor: 1 },
            { coordinate: { of: "jFollow", axis: "b" }, factor: -1 },
          ],
        }],
      };
      // Same mended rig, but with an inverted range that must report an error on admission.
      const coupledInvalid: IAutoMovieRig = {
        ...coupledValid,
        joints: [
          {
            ...coupledValid.joints![0]!,
            motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: 45, most: -45 }, rest: 0 }] },
          },
          coupledValid.joints![1]!,
        ],
      };
      const result = read(db, (context) => {
        const passes = register(context);
        const first = passes.admitRig("stageA/cart1", { rig: cart, keep: ["rear"] });
        const second = passes.admitRig("stageB/cart2", { rig: cart, keep: ["front"] });
        assert.ok(first.success && second.success);
        const stage = passes.prepareSurfaces({
          bodies: [
            { id: "a", rig: first.value },
            { id: "b", rig: second.value },
          ],
        });
        const cleanAdmit = passes.admitRig("stage/clean", { rig: coupledValid, keep: ["lead"] });
        const faultyAdmit = passes.admitRig("stage/faulty", { rig: coupledInvalid, keep: ["lead"] });
        return {
          surfaces: stage.bodies.map((body) => ({
            gaps: (body as { readonly gaps?: () => unknown }).gaps!(),
            lines: (body as { readonly lines?: () => readonly unknown[] }).lines!(),
          })),
          cleanSuccess: cleanAdmit.success,
          faultySuccess: faultyAdmit.success,
        };
      });
      // Canonical rig admission ran once for `cart` despite two different staging/body units.
      assert.equal(
        executed.filter((name) => name === "stagingCompilation.canonicalRig").length,
        3,
      );
      // Canonical gaps BVH map is shared across both bodies.
      assert.equal(result.surfaces[0]!.gaps, result.surfaces[1]!.gaps);
      // Mended invalid rig must not collide with the clean valid rig's cached keep entry.
      assert.equal(result.cleanSuccess, true);
      assert.equal(result.faultySuccess, false);
    } finally {
      db.close();
    }
  });
});
