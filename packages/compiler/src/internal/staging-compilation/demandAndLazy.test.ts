import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsStagingOpening,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerRigReading } from "../../services/AutoMovieCompilerRigReading";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { DRAWN_READERS } from "../rig-reading/DRAWN_READERS";
import { RIG_READERS } from "../rig-reading/RIG_READERS";
import { createSession } from "../session/createSession";
import { productionServices } from "../session/productionServices";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { read } from "../test/read";
import { createCartRig } from "../test/trial/createCartRig";
import { compileStagingMotion } from "./compileStagingMotion";
import { registerPasses } from "./registerPasses";
import { reportPlayed } from "./reportPlayed";
import { resolveDemand } from "./resolveDemand";
import { stagingNeedsDrawn } from "./stagingNeedsDrawn";
import { tellMissed } from "./tellMissed";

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

      // Motion-only compile skips reportStaging and ephemeral check/clearance recording,
      // while keeping `pose` recorded for incremental single-pose reuse.
      const motion = compiler.staging.motion({ staging: "barrier" });
      assert.ok(motion.success);
      const motionRuns = takeExecuted();
      assert.ok(!motionRuns.includes("stagingCompilation.report"));
      assert.ok(!motionRuns.includes("stagingCompilation.check"));
      assert.ok(!motionRuns.includes("stagingCompilation.clearances"));
      assert.ok(motionRuns.includes("stagingCompilation.pose"));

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
    assert.equal(barrierRig.type, "rig");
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
          rig: { ...barrierRig, id: "barrier-first" },
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
        },
        {
          id: "second",
          rig: { ...barrierRig, id: "barrier-second" },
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
    } finally {
      compiler.close();
    }

    // Item 7: `motion(report:false) -> prepareLoads -> loads -> compile(report:false) -> report -> compile(report:true)`
    // with identical outputs must execute `stagingCompilation.played` EXACTLY ONCE and `report` lazily once.
    const verifyOrder = (reverse: boolean): void => {
      const executed: string[] = [];
      const compiler2 = new AutoMovieCompiler({
        observe(event) {
          if (event.type === "execute") executed.push(event.name);
        },
      });
      try {
        assert.ok(compiler2.replace([twoBarriers]).success);
        const demandFalse = { outputs: [{ body: "first" }], report: false } as const;
        const demandTrue = { outputs: [{ body: "first" }], report: true } as const;
        if (!reverse) {
          assert.ok(compiler2.staging.motion({ staging: "two-barriers", demand: demandFalse }).success);
          assert.ok(compiler2.staging.prepareLoads({ staging: "two-barriers", demand: demandFalse }).success);
          assert.ok(compiler2.staging.loads({ staging: "two-barriers", second: 1, side: "right", demand: demandFalse }).success);
          const compiledFalse = compiler2.staging.compile({ staging: "two-barriers", demand: demandFalse });
          assert.ok(compiledFalse.success);
          assert.ok(
            compiledFalse.value.report.statements.every((row) =>
              row.answers.every(({ outcome }) => outcome.type === "untested"),
            ),
          );
          assert.equal(executed.filter((n) => n === "stagingCompilation.report").length, 0);
          assert.ok(compiler2.staging.report({ staging: "two-barriers", demand: demandFalse }).success);
          const compiledTrue = compiler2.staging.compile({ staging: "two-barriers", demand: demandTrue });
          assert.ok(compiledTrue.success);
          assert.ok(
            compiledTrue.value.report.statements.some((row) =>
              row.answers.some(({ outcome }) => outcome.type !== "untested"),
            ),
          );
        } else {
          assert.ok(compiler2.staging.compile({ staging: "two-barriers", demand: demandTrue }).success);
          assert.ok(compiler2.staging.report({ staging: "two-barriers", demand: demandFalse }).success);
          assert.ok(compiler2.staging.compile({ staging: "two-barriers", demand: demandFalse }).success);
          assert.ok(compiler2.staging.motion({ staging: "two-barriers", demand: demandFalse }).success);
          assert.ok(compiler2.staging.prepareLoads({ staging: "two-barriers", demand: demandFalse }).success);
          assert.ok(compiler2.staging.loads({ staging: "two-barriers", second: 1, side: "right", demand: demandFalse }).success);
        }
        assert.equal(executed.filter((n) => n === "stagingCompilation.played").length, 1);
        assert.equal(executed.filter((n) => n === "stagingCompilation.report").length, 1);

        // Negative control: changing horizon, outputs, or tolerance creates a distinct played execution.
        assert.ok(
          compiler2.staging.motion({
            staging: "two-barriers",
            demand: { outputs: [{ body: "second" }], report: false },
          }).success,
        );
        assert.equal(executed.filter((n) => n === "stagingCompilation.played").length, 2);
      } finally {
        compiler2.close();
      }
    };
    verifyOrder(false);
    verifyOrder(true);

    // Count the actual body-local solves, including those whose curves are dropped later.
    const solve = (outputs: readonly string[]) => {
      const database = createDatabase();
      const poses: string[] = [];
      try {
        const records = AutoMovieCompilerRecording.create({ registry: database });
        const operations = AutoMovieCompilerStagingCompilation.open({
          records: {
            record: (definition) => records.record({
              ...definition,
              compute(context, input) {
                if (definition.name === "stagingCompilation.pose")
                  poses.push(definition.identity!(input));
                return definition.compute(context, input);
              },
            }),
          },
          rig: () => assert.fail("Both rigs are inline."),
        });
        const result = read(database, (context) => operations.motion(context, {
          staging: twoBarriers,
          demand: { outputs: outputs.map((body) => ({ body })), report: false },
        }));
        assert.ok(result.success);
        const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: result.value });
        assert.ok(player.success);
        const sample = player.value.read({ second: 1 });
        return {
          values: sample.bodies.map((body) => {
            assert.ok(body.type === "present");
            return body.values[0];
          }),
          solves: twoBarriers.bodies.map(({ id }) => poses.filter((unit) => unit.endsWith(`/${id}`)).length),
        };
      } finally {
        database.close();
      }
    };
    const both = solve(["second", "first"]);
    const first = solve(["first"]);
    const second = solve(["second"]);
    assert.deepEqual(first.values, [both.values[0], 0]);
    assert.deepEqual(second.values, [0, both.values[1]]);
    assert.ok(both.solves.every((count) => count > 0));
    assert.deepEqual([first.solves, second.solves], [[both.solves[0], 0], [0, both.solves[1]]]);
  });

  test("output pruning retains required work and findings across reordered independent rigs", (): void => {
    const trials: { required: boolean; reverse: boolean; all: number; selected: number }[] = [];
    for (const reverse of [false, true]) for (const required of [false, true]) {
      const base = createBarrierStaging({ angle: 60, end: 4 });
      const gate = base.bodies[1]!;
      const id = reverse ? "west" : "east";
      const cart = {
        id, fixed: true, rig: createCartRig("track", [{ id: "front", steers: true }, { id: "rear" }]),
        start: { in: { type: "world" as const }, place: { position: { x: 6, y: 0, z: 0 }, rotation: still } },
      };
      const stage: IAutoMovieStaging = {
        ...base, id: "crossing", report: ["corrections"],
        bodies: reverse ? [cart, gate] : [gate, cart],
        statements: [
          ...base.statements,
          {
            type: "base", id: "straight", body: id,
            during: { type: "interval", from: { type: "instant", id: "closed" }, to: { type: "instant", id: "late" } },
            pace: { type: "eased" },
            keys: ["closed", "late"].map((at) => ({
              at: { type: "instant", id: at }, values: [{ of: "frontFork", axis: "turn", value: 0 }],
            })),
          },
          {
            type: "goal", id: "steer", required,
            when: { type: "moment", at: { type: "instant", id: "open" } },
            aim: {
              type: "measure", measure: { type: "coordinate", coordinate: { body: id, of: "frontFork", axis: "turn" } },
              within: { least: 30, most: 30 },
            },
          },
        ],
      };
      const examine = (all: boolean) => {
        const work: string[] = [];
        const compiler = new AutoMovieCompiler({
          observe(event) {
            if (event.type === "execute") work.push(event.name);
          },
        });
        try {
          assert.ok(compiler.replace([stage]).success);
          const outputs = all ? [{ body: gate.id }, { body: id }] : [{ body: gate.id }];
          const query = { staging: stage.id, demand: { outputs, report: false } };
          const motion = compiler.staging.motion(query);
          assert.ok(motion.success);
          const poses = work.filter((event) => event === "stagingCompilation.pose").length;
          const report = compiler.staging.report(query);
          const final = compiler.staging.compile({ staging: stage.id, demand: { outputs: structuredClone(outputs) } });
          assert.ok(final.success && report.success);
          assert.deepEqual(report.value, final.value.report);
          assert.deepEqual(report.warnings, final.warnings);
          assert.deepEqual(motion.value, final.value.motion);
          assert.equal(work.filter((event) => event === "stagingCompilation.played").length, 1);
          const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: motion.value });
          assert.ok(player.success);
          const sample = player.value.read({ second: 2, side: "left", rates: true });
          const chosen = sample.bodies[reverse ? 1 : 0];
          const other = sample.bodies[reverse ? 0 : 1];
          assert.ok(chosen?.type === "present" && other?.type === "present");
          assert.ok(Math.abs(chosen.values[0]! - 60) <= stage.tolerance.angle);
          assert.ok(Math.abs(other.values[0]! - (required || all ? 30 : 0)) <= stage.tolerance.angle);
          const bad: IAutoMovieStaging = {
            ...stage,
            statements: [...stage.statements, ...["missing-a", "missing-b"].map((name) => ({
              type: "goal" as const, id: name,
              when: { type: "moment" as const, at: { type: "instant" as const, id: "open" } },
              aim: {
                type: "measure" as const, measure: { type: "coordinate" as const, coordinate: { body: id, of: name } },
                within: { least: 0, most: 0 },
              },
            }))],
          };
          const failed = compiler.staging.compile({ ...query, staging: bad });
          assert.ok(!failed.success && failed.value !== null);
          const at = stage.statements.length;
          assert.deepEqual(failed.errors.map(({ segments }) => segments[1]), [at, at + 1]);
          assert.ok(compiler.replace([structuredClone(stage)]).success);
          assert.deepEqual(compiler.staging.motion(query), motion);
          return { poses, chosen, errors: failed.errors };
        } finally {
          compiler.close();
        }
      };
      const full = examine(true);
      const selected = examine(false);
      assert.deepEqual(selected.chosen, full.chosen);
      assert.deepEqual(selected.errors, full.errors);
      trials.push({ required, reverse, all: full.poses, selected: selected.poses });
    }
    assert.ok(trials.every(({ all, selected, required }) =>
      selected > 0 && (required ? selected === all : selected < all)), JSON.stringify(trials));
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
        readers: RIG_READERS,
        drawn: DRAWN_READERS,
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

  test("selective outputs + report:false preserve body order, carrier deps, implicit end, authored fault indices, link/channel/empty/dup/unknown filters, horizons, invalid tolerances, and foldMotion root retention (Item 14)", (): void => {
    const at = (id: string): { readonly type: "instant"; readonly id: string } => ({
      type: "instant",
      id,
    });
    const barrierRig = createBarrierStaging().bodies[1]!.rig;
    const rich: IAutoMovieStaging = {
      type: "staging",
      id: "rich-demand",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      // Implicit end driven by statements (no explicit `end` field).
      bodies: [
        {
          id: "unread-mover",
          rig: { ...ball, id: "unread-ball" },
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
        },
        {
          id: "carrier",
          rig: { ...ball, id: "carrier-ball" },
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 2, y: 0, z: 0 }, rotation: still } },
        },
        {
          id: "rider",
          rig: { ...barrierRig, id: "rider-barrier" },
          fixed: true,
          start: { in: { type: "body", body: "carrier" }, place: { position: { x: 0, y: 1, z: 0 }, rotation: still } },
        },
        {
          id: "invalid-sibling",
          rig: { ...barrierRig, id: "sibling-barrier" },
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 6, y: 0, z: 0 }, rotation: still } },
        },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "mid", at: { type: "second", second: 1 } },
        { type: "instant", id: "stop", at: { type: "second", second: 2 } },
        {
          type: "path",
          id: "move-unread",
          during: { type: "interval", from: at("start"), to: at("stop") },
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: { type: "body", body: "unread-mover" },
            in: { type: "world" },
            points: [{ place: { x: 1, y: 0, z: 0 } }],
            attitude: { type: "free" },
          },
        },
        {
          type: "path",
          id: "move-carrier",
          during: { type: "interval", from: at("start"), to: at("stop") },
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: { type: "body", body: "carrier" },
            in: { type: "world" },
            points: [{ place: { x: 4, y: 0, z: 0 } }],
            attitude: { type: "free" },
          },
        },
        {
          type: "goal",
          id: "lift-rider",
          when: { type: "moment", at: at("mid") },
          aim: {
            type: "measure",
            measure: { type: "coordinate", coordinate: { body: "rider", of: "hinge", axis: "lift" } },
            within: { least: 30, most: 30 },
          },
        },
        {
          type: "goal",
          id: "bad-sibling-goal",
          when: { type: "moment", at: at("stop") },
          aim: {
            type: "measure",
            measure: { type: "coordinate", coordinate: { body: "invalid-sibling", of: "nonexistent", axis: "lift" } },
            within: { least: 10, most: 10 },
          },
        },
      ],
    };

    const compiler = new AutoMovieCompiler();
    const fresh = new AutoMovieCompiler({ capacity: 0 });
    try {
      assert.ok(compiler.replace([rich]).success);
      assert.ok(fresh.replace([rich]).success);

      // Selective outputs on `"rider"` + `report: false`: preserves body order, carrier dep, implicit end, authored error index on statement 6, and cold parity.
      const selDemand = {
        outputs: [{ body: "rider", channels: ["hinge.lift"] }],
        report: false,
      } as const;
      const selWarm = compiler.staging.compile({ staging: "rich-demand", demand: selDemand });
      const selCold = fresh.staging.compile({ staging: "rich-demand", demand: selDemand });
      assert.deepEqual(selWarm, selCold);
      assert.ok(selWarm.value !== null);
      assert.deepEqual(
        selWarm.value.motion.bodies.map((b) => b.id),
        ["unread-mover", "carrier", "rider", "invalid-sibling"],
      );
      assert.equal(selWarm.value.motion.interval.end, 2);
      // Authored finding on statement index 6 (`bad-sibling-goal`) keeps its authored index.
      assert.ok(!selWarm.success);
      assert.ok(selWarm.errors.some((e) => e.segments[0] === "statements" && e.segments[1] === 6));
      // Demanded rider angle is solved accurately on both sides of the cut at t = 1.
      const selPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: selWarm.value.motion });
      assert.ok(selPlayer.success);
      for (const side of ["left", "right"] as const) {
        const s = selPlayer.value.read({ second: 1, side });
        assert.ok(s.bodies[2]?.type === "present");
        assert.ok(Math.abs(s.bodies[2].values[0]! - 30) <= 0.2);
      }

      // Test link-only, joint channel, joint.axis channel, empty, duplicate, and unknown selections.
      const cleanStage: IAutoMovieStaging = {
        ...rich,
        id: "clean-demand",
        statements: rich.statements.slice(0, -1),
      };
      assert.ok(compiler.add(cleanStage).success);
      assert.ok(fresh.add(cleanStage).success);
      const fullClean = compiler.staging.motion({ staging: "clean-demand" });
      assert.ok(fullClean.success);

      for (const demand of [
        { outputs: [{ body: "rider", links: ["arm"] }], report: false },
        { outputs: [{ body: "rider", channels: ["hinge"] }], report: false },
        { outputs: [{ body: "rider", channels: ["hinge.lift"] }], report: false },
        { outputs: [{ body: "rider" }, { body: "rider" }], report: false },
        { outputs: [], report: false },
        { outputs: [{ body: "ghost", links: ["nope"], channels: ["nope.x"] }], report: false },
      ] as const) {
        const warm = compiler.staging.motion({ staging: "clean-demand", demand });
        const cold = fresh.staging.motion({ staging: "clean-demand", demand });
        assert.ok(warm.success && cold.success);
        assert.deepEqual(warm.value, cold.value);
      }

      // Horizons: 0, exact cut (1), beyond end (99), nonfinite (NaN, Infinity, -5 -> 0), and invalid tolerance ignored.
      const h0 = compiler.staging.motion({ staging: "clean-demand", demand: { horizon: 0 } });
      const hNeg = compiler.staging.motion({ staging: "clean-demand", demand: { horizon: -5 } });
      const hCut = compiler.staging.motion({ staging: "clean-demand", demand: { horizon: 1 } });
      const hBeyond = compiler.staging.motion({ staging: "clean-demand", demand: { horizon: 99 } });
      const hNaN = compiler.staging.motion({ staging: "clean-demand", demand: { horizon: Number.NaN } });
      const hInf = compiler.staging.motion({ staging: "clean-demand", demand: { horizon: Number.POSITIVE_INFINITY } });
      const badTol = compiler.staging.motion({
        staging: "clean-demand",
        demand: { tolerance: { distance: -1, angle: 0, time: Number.NaN } },
      });
      assert.ok(h0.success && hNeg.success && hCut.success && hBeyond.success && hNaN.success && hInf.success && badTol.success);
      assert.equal(h0.value.interval.end, 0);
      assert.equal(hNeg.value.interval.end, 0);
      assert.equal(hCut.value.interval.end, 1);
      assert.equal(hBeyond.value.interval.end, 2);
      assert.equal(hNaN.value.interval.end, 2);
      assert.equal(hInf.value.interval.end, 2);
      assert.equal(badTol.value.digest, fullClean.value.digest);

      // Overlap parity on [0, 1] between `hCut` and `fullClean` on both sides at t = 1.
      const pCut = AutoMovieKinematicsMotionPlaying.prepare({ motion: hCut.value });
      const pFull = AutoMovieKinematicsMotionPlaying.prepare({ motion: fullClean.value });
      assert.ok(pCut.success && pFull.success);
      const cutEnd = pCut.value.read({ second: 1, side: "left" });
      const fullMid = pFull.value.read({ second: 1, side: "left" });
      assert.ok(cutEnd.bodies[2]?.type === "present" && fullMid.bodies[2]?.type === "present");
      assert.ok(Math.abs(cutEnd.bodies[2].values[0]! - fullMid.bodies[2].values[0]!) <= 1e-6);

      // Independently exercise `playStagingMotion`'s foldMotion branches: dropped place only, attitude only, failed fold, and no-drop path.
      // Add a base+goal correction on `"rider"` so `foldAll` invokes `passes.foldMotion` deterministically.
      const foldableStage: IAutoMovieStaging = {
        ...cleanStage,
        id: "foldable-demand",
        statements: [
          ...cleanStage.statements,
          {
            type: "base",
            id: "rider-base",
            body: "rider",
            during: { type: "interval", from: at("start"), to: at("stop") },
            pace: { type: "eased" },
            keys: [
              { at: at("start"), values: [{ of: "hinge", axis: "lift", value: 0 }] },
              { at: at("stop"), values: [{ of: "hinge", axis: "lift", value: 0 }] },
            ],
          },
        ],
      };
      const db = createDatabase();
      try {
        const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
        for (const mode of ["drop-place", "drop-attitude", "fail-fold", "no-drop"] as const) {
          let foldCalls: number = 0;
          const res = read(db, (context) => {
            const basePasses = register(context);
            const wrappedPasses: AutoMovieKinematicsStepPlaying.IPasses = {
              ...basePasses,
              foldMotion: (foldProps) => {
                ++foldCalls;
                if (mode === "fail-fold") {
                  return {
                    success: false,
                    value: null,
                    errors: [AutoMovieKinematicsFindingPlacing.write({
                      kind: "unsupported",
                      segments: [],
                      value: null,
                      expected: "folded",
                      reason: "forced fold failure",
                      fix: "retry",
                    })],
                  };
                }
                const folded = basePasses.foldMotion(foldProps);
                if (!folded.success) return folded;
                if (mode === "no-drop") return folded;
                return {
                  ...folded,
                  value: folded.value.map((piece, idx) =>
                    idx === 0
                      ? {
                          ...piece,
                          ...(mode === "drop-place" ? { place: null } : { attitude: null }),
                        }
                      : piece,
                  ),
                };
              },
            };
            return compileStagingMotion({
              passes: wrappedPasses,
              staging: foldableStage,
              continues: null,
              demand: { outputs: [{ body: "rider" }], report: false },
              rig: () => { throw new Error("inline rigs only"); },
            });
          });
          assert.ok(foldCalls > 0, `expected foldMotion to be called in mode ${mode}`);
          assert.ok(res.value !== null);
          if (mode === "fail-fold") {
            assert.equal(res.success, false);
            assert.ok(res.errors.some((e) => e.reason.includes("forced fold failure")));
          } else {
            assert.equal(res.success, true);
          }
        }
      } finally {
        db.close();
      }
    } finally {
      compiler.close();
      fresh.close();
    }
  });

  test("reportPlayed skips writeLaid for untouched path bodies and invokes writeLaid when the path body itself is corrected (Item 14)", (): void => {
    const at = (id: string): { readonly type: "instant"; readonly id: string } => ({
      type: "instant",
      id,
    });
    const baseStaging = (correctPathBody: boolean): IAutoMovieStaging => ({
      type: "staging",
      id: correctPathBody ? "path-corrected" : "path-untouched",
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
      ...(correctPathBody ? { report: ["corrections"] as const } : {}),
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
    });

    const runWithLaidCheck = (correctPathBody: boolean): { readonly laidPassed: unknown; readonly extraWrites: number } => {
      const db = createDatabase();
      try {
        const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
        let laidPassed: unknown = undefined;
        let extraWrites: number = 0;
        read(db, (context) => {
          const passes = register(context);
          const played = compileStagingMotion({
            passes,
            staging: baseStaging(correctPathBody),
            continues: null,
            rig: () => { throw new Error("inline rigs only"); },
          });
          assert.ok(played.success);
          const tracked: AutoMovieKinematicsStepPlaying.IPasses = {
            ...passes,
            writeMotion: (unit, props) => {
              ++extraWrites;
              return passes.writeMotion(unit, props);
            },
            reportStaging: (unit, props) => {
              laidPassed = props.laid;
              return passes.reportStaging(unit, props);
            },
          };
          const reported = reportPlayed(tracked, played.value);
          const slideRow = reported.report.statements.find(({ statement }) => statement.path[0] === "slide");
          assert.ok(slideRow && slideRow.answers.every(({ outcome }) => outcome.type === "met"));
          if (!correctPathBody) {
            // Untouched path body reuses `motion` directly as `laid` without running `writeLaid`.
            assert.equal(laidPassed, played.value.motion);
          } else {
            // Positive control: `writeLaid` produces a distinct pre-correction motion (hinged at 0 deg vs corrected 45 deg)!
            assert.ok(laidPassed !== null && laidPassed !== played.value.motion);
            const laidPlayer = AutoMovieKinematicsMotionPlaying.prepare({
              motion: laidPassed as typeof played.value.motion,
            });
            const finalPlayer = AutoMovieKinematicsMotionPlaying.prepare({
              motion: played.value.motion,
            });
            assert.ok(laidPlayer.success && finalPlayer.success);
            const laidAt1 = laidPlayer.value.read({ second: 1 });
            const finalAt1 = finalPlayer.value.read({ second: 1 });
            assert.ok(laidAt1.bodies[1]?.type === "present" && finalAt1.bodies[1]?.type === "present");
            assert.ok(Math.abs(laidAt1.bodies[1].values[0]!) <= 0.2);
            assert.ok(Math.abs(finalAt1.bodies[1].values[0]! - 45) <= 0.2);
          }
        });
        return { laidPassed, extraWrites };
      } finally {
        db.close();
      }
    };

    const untouched = runWithLaidCheck(false);
    assert.equal(untouched.extraWrites, 0);
    const corrected = runWithLaidCheck(true);
    assert.equal(corrected.extraWrites, 0);
  });

  test("loads and prepareLoads propagate motion errors beside fallback readers, tellMissed reports exhausted rounds, and opaque played answers charge real bytes", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      // A missing rig reference on a second body produces a played-motion error alongside the playable barrier motion.
      const base: IAutoMovieStaging = createBarrierStaging();
      const failing: IAutoMovieStaging = {
        ...base,
        id: "failing-loads",
        bodies: [
          ...base.bodies,
          {
            id: "ghost",
            rig: { type: "reference", target: "rig", id: "missing-rig" },
            start: {
              in: { type: "world" },
              place: { position: { x: 0, y: 0, z: 0 }, rotation: still },
            },
          },
        ],
      };
      assert.ok(compiler.replace([failing]).success);
      const compiled = compiler.staging.compile({ staging: failing.id });
      assert.ok(!compiled.success);
      assert.ok(compiled.value !== null);

      const prepared = compiler.staging.prepareLoads({ staging: failing.id });
      assert.ok(!prepared.success);
      assert.ok(prepared.value !== null);
      assert.ok(prepared.errors.some(({ kind }) => kind === "reference"));

      const loaded = compiler.staging.loads({ staging: failing.id, second: 1, side: "right" });
      assert.ok(!loaded.success);
      assert.ok(loaded.value !== null);
      assert.ok(loaded.errors.some(({ kind }) => kind === "reference"));
      assert.deepEqual(
        loaded.value,
        prepared.value.read({ second: 1, side: "right" }),
      );

      // tellMissed emits an honest `undecided` warning for exhausted report.rounds.
      const fakeResolved = {
        staging: failing,
        bodies: failing.bodies.map((b) => ({ id: b.id })),
        statements: [],
      } as unknown as Parameters<typeof tellMissed>[0]["staging"];
      const roundFindings = tellMissed({
        staging: fakeResolved,
        report: {
          ...compiled.value.report,
          statements: [],
          limits: [],
          pairs: [],
          rounds: [
            {
              work: "meeting",
              bodies: ["ball", "barrier"],
              interval: { start: 0.25, end: 0.5 },
              rounds: 4,
              remains: { value: 0.03, unit: "m" },
            },
          ],
        },
      });
      assert.equal(roundFindings.length, 1);
      assert.equal(roundFindings[0]?.kind, "undecided");
      assert.equal(roundFindings[0]?.severity, "warning");
      assert.deepEqual(roundFindings[0]?.segments, ["bodies", 0]);
    } finally {
      compiler.close();
    }

    // Opaque answers retain real byte charges in session memory (well above flat 8 bytes).
    const db = createDatabase();
    try {
      const opaqueQuery = db.register<null, { readonly data: Float64Array }, never>({
        name: "test.opaqueRetained",
        opaque: true,
        execute: () => ({ success: true, value: { data: new Float64Array(256) } }),
      });
      const res = db.bind("", [])({}, (context) => opaqueQuery(context, { input: null }));
      assert.ok(res.success);
      assert.ok(db.memory().retained >= 2048);
    } finally {
      db.close();
    }
  });
});
