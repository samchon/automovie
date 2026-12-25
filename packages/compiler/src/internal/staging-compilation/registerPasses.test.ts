import type {
  IAutoMovieCompilerRecords,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import {
  AutoMovieKinematicsApproachLaying,
  AutoMovieKinematicsClearanceMeasuring,
  AutoMovieKinematicsPoseSolve,
  AutoMovieKinematicsReach,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsStagingOpening,
  AutoMovieKinematicsSurfacePreparing,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { createSharedStore } from "../records/createSharedStore";
import { read } from "../test/read";
import { registerPasses } from "./registerPasses";

const still = { x: 0, y: 0, z: 0, w: 1 };
const origin = { position: { x: 0, y: 0, z: 0 }, rotation: still };

function hingedStaging(angle: number): IAutoMovieStaging {
  const rig: IAutoMovieRig = {
    type: "rig",
    id: "arm",
    materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: [
      { id: "base", mass: null, solids: [] },
      {
        id: "limb",
        mass: { mass: 2, centre: { x: 0.3, y: 0, z: 0 }, moments: { x: 0.01, y: 0.05, z: 0.05 }, products: { x: 0, y: 0, z: 0 } },
        solids: [{ kind: "box", id: "bar", material: "steel", halfExtents: { x: 0.3, y: 0.04, z: 0.04 }, transform: { position: { x: 0.3, y: 0, z: 0 }, rotation: still } }],
      },
    ],
    joints: [{
      id: "hinge",
      parent: "base",
      child: "limb",
      frame: origin,
      motion: {
        type: "axes",
        axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
      },
    }],
    sites: [{
      id: "tip",
      on: { type: "link", id: "limb", frame: { position: { x: 0.6, y: 0, z: 0 }, rotation: still } },
      surface: { type: "point" },
      material: "steel",
    }],
  };
  return {
    type: "staging",
    id: "arm-stage",
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: { type: "instant", id: "stop" },
    bodies: [{ id: "arm", rig, fixed: true, start: { in: { type: "world" }, place: origin } }],
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "stop", at: { type: "second", second: 2 } },
      {
        type: "goal",
        id: "lift",
        when: { type: "moment", at: { type: "instant", id: "stop" } },
        aim: {
          type: "measure",
          measure: { type: "coordinate", coordinate: { body: "arm", of: "hinge", axis: "turn" } },
          within: { least: angle, most: angle },
        },
      },
    ],
  };
}

describe("registerPasses memoization and unrecorded-pass guarantees", (): void => {
  test("records pose and approach with exact dispatch/compute/reuse multiplicity, strips boundReach, drains unused beside versions, and keeps check/clearances/reach unrecorded", (): void => {
    const dispatches: Map<string, number> = new Map();
    const computes: Map<string, number> = new Map();
    const observedExecutes: Map<string, number> = new Map();
    const observedReuses: Map<string, number> = new Map();
    const definitions: Map<string, { readonly frozen?: boolean }> = new Map();

    const bump = (map: Map<string, number>, key: string): void => {
      map.set(key, (map.get(key) ?? 0) + 1);
    };

    const db = createDatabase({
      observe(event) {
        if (event.type === "execute") bump(observedExecutes, event.name);
        if (event.type === "reuse") bump(observedReuses, event.name);
      },
    });
    try {
      const baseRecords: IAutoMovieCompilerRecords = AutoMovieCompilerRecording.create({ registry: db });
      const trackedRecords: IAutoMovieCompilerRecords = {
        record(definition) {
          definitions.set(definition.name, { frozen: definition.frozen });
          const runner = baseRecords.record({
            ...definition,
            compute(context, input) {
              const unit = definition.identity?.(input);
              bump(computes, unit === undefined ? definition.name : `${definition.name}|${unit}`);
              return definition.compute(context, input);
            },
          });
          return (context, input) => {
            const unit = definition.identity?.(input);
            bump(dispatches, unit === undefined ? definition.name : `${definition.name}|${unit}`);
            return runner(context, input);
          };
        },
      };

      const passesFor = registerPasses(trackedRecords);

      // Verify restored TypedArray-bearing pass definitions do not enable redundant frozen walks,
      // and ephemeral check/clearances/reach are not registered at all.
      for (const name of [
        "stagingCompilation.pose",
        "stagingCompilation.approach",
        "stagingCompilation.canonicalRig",
        "stagingCompilation.rig",
        "stagingCompilation.rigClearance",
        "stagingCompilation.motion",
      ]) {
        assert.ok(definitions.has(name), `missing definition ${name}`);
        assert.notEqual(definitions.get(name)?.frozen, true, `${name} must not enable frozen walks`);
      }
      for (const ephemeral of [
        "stagingCompilation.check",
        "stagingCompilation.clearances",
        "stagingCompilation.reach",
      ]) {
        assert.equal(definitions.has(ephemeral), false, `${ephemeral} must remain unrecorded`);
      }

      const opened30 = read(db, (context) =>
        AutoMovieKinematicsStagingOpening.read({
          passes: passesFor(context),
          staging: hingedStaging(30),
          rig: () => assert.fail("inline rig"),
        }),
      );
      const opened45 = read(db, (context) =>
        AutoMovieKinematicsStagingOpening.read({
          passes: passesFor(context),
          staging: hingedStaging(45),
          rig: () => assert.fail("inline rig"),
        }),
      );
      assert.ok(opened30.success && opened45.success);

      const zeroPose: IAutoMovieResolvedPose = {
        bodies: [{ body: 0, root: origin, values: Float64Array.of(0), velocity: null, rates: null }],
      };
      const poseInputOf = (
        staging: typeof opened30.value.staging,
        withBoundReach: boolean,
      ): AutoMovieKinematicsPoseSolve.IProps => ({
        staging,
        part: {
          unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
          statements: Int32Array.of(0),
          after: new Int32Array(0),
        },
        second: 2,
        side: "left",
        seconds: Float64Array.of(0, 2, 0, 2),
        near: zeroPose,
        costs: Float64Array.of(1),
        habits: Int32Array.of(0),
        guess: null,
        kept: [],
        ways: [],
        rolled: [],
        tied: [],
        tracks: [],
        moved: [],
        solids: null,
        bases: null,
        masses: [],
        reach: null,
        rates: null,
        rounds: 20,
        ...(withBoundReach ? { boundReach: AutoMovieKinematicsReach.bound } : {}),
      });

      const unitPose = "arm-stage/stop/arm";
      const poseA = poseInputOf(opened30.value.staging, false);
      const poseAWithReach = poseInputOf(opened30.value.staging, true);
      const poseB = poseInputOf(opened45.value.staging, false);

      // 3 dispatches across two rounds in request 1 + request 2 (including `boundReach` callback):
      // expect 3 dispatches, 1 compute, 2 reuses, 1 stored pose record with no function in key.
      const r1 = read(db, (context) => {
        const p = passesFor(context);
        return [
          p.solvePose(unitPose, poseA),
          p.solvePose(unitPose, poseAWithReach),
        ] as const;
      });
      const r2 = read(db, (context) => passesFor(context).solvePose(unitPose, poseA));
      assert.ok(r1[0].success && r1[1].success && r2.success);
      assert.deepEqual(r1[0].value, r1[1].value);
      assert.deepEqual(r1[0].value, r2.value);
      const coldPoseA = AutoMovieKinematicsPoseSolve.solve(poseA);
      assert.ok(coldPoseA.success);
      assert.deepEqual(r1[0].value, coldPoseA.value);
      assert.equal(dispatches.get(`stagingCompilation.pose|${unitPose}`), 3);
      assert.equal(computes.get(`stagingCompilation.pose|${unitPose}`), 1);
      assert.equal(observedExecutes.get("stagingCompilation.pose"), 1);
      assert.equal(observedReuses.get("stagingCompilation.pose"), 2);
      const poseRecords = [...db.store.records.values()].filter(
        (rec) => rec.query.name === "stagingCompilation.pose",
      );
      assert.equal(poseRecords.length, 1);
      assert.equal(
        "boundReach" in ((poseRecords[0]!.key.input as { readonly props: Record<string, unknown> }).props),
        false,
      );

      // Change one semantic prop -> 1 further execution matching cold result.
      const rB = read(db, (context) => passesFor(context).solvePose(unitPose, poseB));
      assert.ok(rB.success);
      const coldPoseB = AutoMovieKinematicsPoseSolve.solve(poseB);
      assert.ok(coldPoseB.success);
      assert.deepEqual(rB.value, coldPoseB.value);
      assert.equal(computes.get(`stagingCompilation.pose|${unitPose}`), 2);

      // Two versions of one unit in one request (A, B, A, B) then (B, A) next request ->
      // reuse both via beside without extra computes, and unused beside drains once only A is asked.
      const unitMulti = "arm-stage/multi/arm";
      const multi1 = read(db, (context) => {
        const p = passesFor(context);
        return [
          p.solvePose(unitMulti, poseA),
          p.solvePose(unitMulti, poseB),
          p.solvePose(unitMulti, poseA),
          p.solvePose(unitMulti, poseB),
        ] as const;
      });
      const multi2 = read(db, (context) => {
        const p = passesFor(context);
        return [
          p.solvePose(unitMulti, poseB),
          p.solvePose(unitMulti, poseA),
        ] as const;
      });
      assert.deepEqual(multi1[0].value, coldPoseA.value);
      assert.deepEqual(multi1[1].value, coldPoseB.value);
      assert.deepEqual(multi2[0].value, coldPoseB.value);
      assert.deepEqual(multi2[1].value, coldPoseA.value);
      assert.equal(computes.get(`stagingCompilation.pose|${unitMulti}`), 2);
      assert.ok(db.store.beside.size >= 1);
      // Next request asks only version A -> unused beside version B drains.
      read(db, (context) => passesFor(context).solvePose(unitMulti, poseA));
      assert.equal(db.store.beside.size, 0);

      // Approach memoization: 3 dispatches across 2 requests -> 1 compute, 2 reuses; semantic change -> +1 compute.
      const unitApproach = "arm-stage/arm/start/0";
      const approachOf = (targetAngle: number): AutoMovieKinematicsApproachLaying.IProps => ({
        from: zeroPose,
        over: null,
        start: 0,
        targets: [{
          second: 2,
          pose: {
            bodies: [{
              body: 0,
              root: origin,
              values: Float64Array.of(targetAngle),
              velocity: null,
              rates: null,
            }],
          },
          through: [],
          time: { begin: 0, peak: 0.5, share: null, stop: null },
          own: [{ body: 0, coordinate: 0, begin: 0, peak: 0.5, share: null, stop: null }],
          beside: [],
        }],
        unknowns: [{
          body: 0,
          root: false,
          coordinates: Int32Array.of(0),
          tolerances: Float64Array.of(0.1),
        }],
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      });
      const app30 = approachOf(30);
      const app45 = approachOf(45);
      const a1 = read(db, (context) => {
        const p = passesFor(context);
        return [p.layApproach(unitApproach, app30), p.layApproach(unitApproach, app30)] as const;
      });
      const a2 = read(db, (context) => passesFor(context).layApproach(unitApproach, app30));
      assert.ok(a1[0].success && a1[1].success && a2.success);
      assert.deepEqual(a1[0].value, a2.value);
      const coldApp30 = AutoMovieKinematicsApproachLaying.lay(app30);
      assert.ok(coldApp30.success);
      assert.deepEqual(a1[0].value, coldApp30.value);
      assert.equal(dispatches.get(`stagingCompilation.approach|${unitApproach}`), 3);
      assert.equal(computes.get(`stagingCompilation.approach|${unitApproach}`), 1);
      assert.equal(observedExecutes.get("stagingCompilation.approach"), 1);
      assert.equal(observedReuses.get("stagingCompilation.approach"), 2);
      const a45 = read(db, (context) => passesFor(context).layApproach(unitApproach, app45));
      assert.ok(a45.success);
      assert.equal(computes.get(`stagingCompilation.approach|${unitApproach}`), 2);

      // Explicitly invoke unrecorded `boundReach`, `measureClearances`, and `checkBase`:
      // real service results returned, ZERO records/beside/execute/reuse events.
      const rig0 = opened30.value.staging.bodies[0]!.rig;
      const ephemeralRes = read(db, (context) => {
        const p = passesFor(context);
        const reach = p.boundReach({
          rig: rig0,
          from: { link: 0, transform: origin },
          to: { link: 1, transform: { position: { x: 0.6, y: 0, z: 0 }, rotation: still } },
          free: null,
          values: Float64Array.of(0),
        });
        const prep = p.prepareClearance("prep", { rigs: [rig0] });
        const schedule = p.cutPhases({
          staging: opened30.value.staging,
          seconds: Float64Array.of(0, 2, 0, 2),
          missed: [],
        }).value;
        const cleared = p.measureClearances("clr", {
          staging: opened30.value.staging,
          prepared: prep.value,
          pieces: [],
          schedule,
          moving: [],
          later: [],
          last: null,
        });
        const checked = p.checkBase("chk", {
          staging: opened30.value.staging,
          reads: opened30.value.reads,
          pieces: [],
          masses: [],
          clearances: [],
          wanted: [],
          schedule,
          interval: { start: 0, end: 2 },
          last: null,
        });
        return { reach, cleared, checked };
      });
      assert.ok(ephemeralRes.reach.success);
      assert.ok(ephemeralRes.reach.value.most > 0.5);
      assert.ok(ephemeralRes.cleared.success);
      assert.ok(ephemeralRes.checked.success);
      for (const ephemeral of [
        "stagingCompilation.check",
        "stagingCompilation.clearances",
        "stagingCompilation.reach",
      ]) {
        assert.equal(observedExecutes.get(ephemeral), undefined);
        assert.equal(observedReuses.get(ephemeral), undefined);
        assert.equal(
          [...db.store.records.values()].some((rec) => rec.query.name === ephemeral),
          false,
        );
      }
    } finally {
      db.close();
    }
  });

  test("prepareClearance matches bulk prepare for [], [A], [A,B,A] with shifted parents, first offsets, rules, fault segments, and 1 compute per distinct rig (Item 15)", (): void => {
    const executes: Map<string, number> = new Map();
    const db = createDatabase({
      observe(event) {
        if (event.type === "execute")
          executes.set(event.name, (executes.get(event.name) ?? 0) + 1);
      },
    });
    const rigOf = (id: string, halfX: number, badSolid: boolean = false): IAutoMovieRig => ({
      type: "rig",
      id,
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "base", mass: null, solids: [] },
        {
          id: "arm",
          mass: { mass: 2, centre: { x: halfX, y: 0, z: 0 }, moments: { x: 0.01, y: 0.05, z: 0.05 }, products: { x: 0, y: 0, z: 0 } },
          solids: [
            badSolid
              ? {
                  kind: "mesh",
                  id: "broken",
                  material: "steel",
                  positions: Float64Array.of(0, 0, 0),
                  indices: Uint32Array.of(0, 0, 0),
                  closed: true,
                  transform: origin,
                }
              : {
                  kind: "box",
                  id: "bar",
                  material: "steel",
                  halfExtents: { x: halfX, y: 0.05, z: 0.05 },
                  transform: { position: { x: halfX, y: 0, z: 0 }, rotation: still },
                },
          ],
        },
      ],
      joints: [{
        id: "hinge",
        parent: "base",
        child: "arm",
        frame: origin,
        motion: {
          type: "axes",
          axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
        },
      }],
    });
    try {
      const passesFor = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      const a = AutoMovieKinematicsRigAdmission.admit({ rig: rigOf("rig-a", 0.3) });
      const b = AutoMovieKinematicsRigAdmission.admit({ rig: rigOf("rig-b", 0.5) });
      assert.ok(a.success && b.success && a.value !== null && b.value !== null);

      const rigA: IAutoMovieResolvedRig = a.value;
      const rigB: IAutoMovieResolvedRig = b.value;

      // Empty `[]`, single `[A]`, and multi `[A, B, A]` must match direct bulk `AutoMovieKinematicsClearanceMeasuring.prepare`.
      for (const list of [[], [rigA], [rigA, rigB, rigA]] as const) {
        const bulk = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: list });
        const cached = read(db, (context) => passesFor(context).prepareClearance("prep", { rigs: list }));
        assert.equal(cached.success, bulk.success);
        assert.deepEqual(cached.value.first, bulk.value.first);
        assert.deepEqual(cached.value.bodies.links, bulk.value.bodies.links);
        assert.deepEqual(cached.value.bodies.balls, bulk.value.bodies.balls);
        assert.deepEqual(cached.value.bodies.faults, bulk.value.bodies.faults);
        assert.deepEqual(cached.value.rules, bulk.value.rules);
        if (list.length === 3) {
          // Verify nonzero parent shifts in second (`B`) and third (`A`) entries.
          assert.deepEqual(Array.from(cached.value.first), [0, 2, 4]);
          assert.equal(cached.value.bodies.links[1]!.parent, 0);
          assert.equal(cached.value.bodies.links[3]!.parent, 2);
          assert.equal(cached.value.bodies.links[5]!.parent, 4);
        }
      }
      // Exactly 1 `rigClearance` compute per distinct rig (`rigA` and `rigB`).
      assert.equal(executes.get("stagingCompilation.rigClearance"), 2);

      // Verify shifted fault segments when a rig with a faulty solid appears after another rig.
      const faulty = AutoMovieKinematicsRigAdmission.admit({ rig: rigOf("rig-bad", 0.2, true) });
      if (faulty.value !== null) {
        const directSingle = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [faulty.value] });
        const directBulk = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [rigA, faulty.value] });
        const cachedBulk = read(db, (context) =>
          passesFor(context).prepareClearance("prep-bad", { rigs: [rigA, faulty.value!] }),
        );
        assert.equal(cachedBulk.success, directBulk.success);
        if (!directSingle.success && !directBulk.success && !cachedBulk.success) {
          assert.deepEqual(
            cachedBulk.errors.map((e) => e.segments),
            directBulk.errors.map((e) => e.segments),
          );
        }
      }
    } finally {
      db.close();
    }
  });

  test("normalizes coupled keep masks, separates clean vs mended rigs, remaps canonicalLines/gaps by link ID lazily, and shares across sessions (Item 15)", (): void => {
    const shared = createSharedStore({ version: "passes-item-15", capacity: 16 * 1024 * 1024 });
    const openEnv = () => {
      const executes: Map<string, number> = new Map();
      const db = createDatabase({
        shared,
        observe(event) {
          if (event.type === "execute")
            executes.set(event.name, (executes.get(event.name) ?? 0) + 1);
        },
      });
      const passesFor = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      return { db, passesFor, executes };
    };

    const coupledRig = (props: {
      readonly restOverride?: number;
      readonly line?: number;
    } = {}): IAutoMovieRig => ({
      type: "rig",
      id: "coupled-rig",
      ...(props.line === undefined ? {} : { location: { file: "coupled.ts", line: props.line, column: 1 } }),
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "root", mass: null, solids: [] },
        { id: "ghostA", mass: null, solids: [] },
        { id: "ghostB", mass: null, solids: [] },
        {
          id: "driver",
          mass: { mass: 2, centre: { x: 0.25, y: 0, z: 0 }, moments: { x: 0.01, y: 0.02, z: 0.02 }, products: { x: 0, y: 0, z: 0 } },
          solids: [{
            kind: "box",
            id: "bar",
            material: "steel",
            halfExtents: { x: 0.25, y: 0.04, z: 0.04 },
            transform: { position: { x: 0.25, y: 0, z: 0 }, rotation: still },
          }],
        },
      ],
      joints: [
        {
          id: "jLead",
          parent: "root",
          child: "driver",
          frame: origin,
          motion: {
            type: "axes",
            axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -45, most: 45 }, rest: props.restOverride ?? 0 }],
          },
        },
        {
          id: "jGhostA",
          parent: "root",
          child: "ghostA",
          frame: origin,
          motion: {
            type: "axes",
            axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -45, most: 45 }, rest: 0 }],
          },
        },
        {
          id: "jGhostB",
          parent: "root",
          child: "ghostB",
          frame: origin,
          motion: {
            type: "axes",
            axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -45, most: 45 }, rest: 0 }],
          },
        },
      ],
      couplings: [
        {
          type: "table",
          id: "followA",
          leader: { of: "jLead", axis: "turn" },
          follower: { of: "jGhostA", axis: "turn" },
          rows: [{ leader: -45, follower: -45 }, { leader: 45, follower: 45 }],
        },
        {
          type: "table",
          id: "followB",
          leader: { of: "jLead", axis: "turn" },
          follower: { of: "jGhostB", axis: "turn" },
          rows: [{ leader: -45, follower: -45 }, { leader: 45, follower: 45 }],
        },
      ],
    });

    const env1 = openEnv();
    const env2 = openEnv();
    try {
      const cleanRig = coupledRig({ line: 1 });
      const movedRig = coupledRig({ line: 99 });
      // Mended rig: rest 90 deg lies outside [-45, 45], so admission clamps it with a finding while producing a resolved rig.
      const mendedRig = coupledRig({ restOverride: 90, line: 1 });

      // Keep-mask normalization: duplicates and reordered names share one `stagingCompilation.rig` record, and moved location reuses it.
      const admitted = read(env1.db, (context) => {
        const p = env1.passesFor(context);
        const kEmpty = p.admitRig("u0", { rig: cleanRig, keep: [] });
        const kA = p.admitRig("u1", { rig: cleanRig, keep: ["ghostA"] });
        const kAB = p.admitRig("u2", { rig: cleanRig, keep: ["ghostA", "ghostB"] });
        const kBAdup = p.admitRig("u3", { rig: movedRig, keep: ["ghostB", "ghostA", "ghostB"] });
        const kMended = p.admitRig("u4", { rig: mendedRig, keep: ["ghostA"] });
        return { kEmpty, kA, kAB, kBAdup, kMended };
      });
      assert.ok(admitted.kEmpty.success && admitted.kA.success && admitted.kAB.success && admitted.kBAdup.success);
      assert.ok(admitted.kEmpty.value && admitted.kA.value && admitted.kAB.value && admitted.kBAdup.value);
      assert.deepEqual(admitted.kBAdup.value, admitted.kAB.value);
      // Clean canonical rig admitted once, mended canonical rig admitted once (2 canonicalRigs).
      assert.equal(env1.executes.get("stagingCompilation.canonicalRig"), 2);
      // Distinct keep masks on clean rig: [], ["ghostA"], ["ghostA","ghostB"] (3) + mended ["ghostA"] (1) = 4.
      assert.equal(env1.executes.get("stagingCompilation.rig"), 4);
      // Clean vs mended findings must remain distinct even if mended digest matches.
      assert.equal(admitted.kMended.success, false);

      // Prepare surfaces across masks in order `[] -> ["ghostA"] -> ["ghostA","ghostB"]` + empty digest fallback:
      // 0 `canonicalLines`/`gaps` executions BEFORE first demand!
      const rigsToTest: readonly IAutoMovieResolvedRig[] = [
        admitted.kEmpty.value,
        admitted.kA.value,
        admitted.kAB.value,
      ];
      type SurfaceBody = {
        readonly lines: () => readonly AutoMovieKinematicsSurfacePreparing.ILine[];
        readonly gaps: () => AutoMovieKinematicsSurfacePreparing.IGaps;
      };
      const fakeStagingOf = (rigs: readonly IAutoMovieResolvedRig[]): IAutoMovieResolvedStaging =>
        ({ bodies: rigs.map((rig, i) => ({ id: `b${i}`, rig })) }) as unknown as IAutoMovieResolvedStaging;

      read(env1.db, (context) => {
        const surf = env1.passesFor(context).prepareSurfaces(fakeStagingOf(rigsToTest));
        assert.equal(env1.executes.get("stagingCompilation.canonicalLines") ?? 0, 0);
        assert.equal(env1.executes.get("stagingCompilation.gaps") ?? 0, 0);

        for (let i: number = 0; i < rigsToTest.length; ++i) {
          const rig = rigsToTest[i]!;
          const body = surf.bodies[i] as unknown as SurfaceBody;
          const gotLines = body.lines();
          const gotGaps = body.gaps();
          const directLines = AutoMovieKinematicsSurfacePreparing.lines(rig);
          const directGaps = AutoMovieKinematicsSurfacePreparing.gaps(rig);
          // Compare mapped lines by link ID against uncached preparation.
          assert.deepEqual(
            gotLines.map((l) => rig.links[l.link]!.id),
            directLines.map((l) => rig.links[l.link]!.id),
          );
          assert.equal(gotLines.length, directLines.length);
          assert.deepEqual(gotGaps, directGaps);
        }
        // Empty digest fallback still succeeds and matches direct lines.
        const emptyDigestRig: IAutoMovieResolvedRig = { ...admitted.kA.value!, digest: "", whole: undefined };
        const fallbackSurf = env1.passesFor(context).prepareSurfaces(fakeStagingOf([emptyDigestRig]));
        const fallbackLines = (fallbackSurf.bodies[0] as unknown as SurfaceBody).lines();
        assert.deepEqual(
          fallbackLines.map((l) => emptyDigestRig.links[l.link]!.id),
          AutoMovieKinematicsSurfacePreparing.lines(emptyDigestRig).map((l) => emptyDigestRig.links[l.link]!.id),
        );
      });
      // For the 3 coupled masks sharing `canonicalKey`, `canonicalLines` and `gaps` each ran ONCE (+1 for emptyDigest fallback lines).
      assert.equal(env1.executes.get("stagingCompilation.canonicalLines"), 2);
      assert.equal(env1.executes.get("stagingCompilation.gaps"), 1);

      // Second session sharing `sharedStore` in reverse mask order `["ghostA","ghostB"] -> []` reuses with 0 executes!
      read(env2.db, (context) => {
        const rev = [admitted.kAB.value!, admitted.kEmpty.value!];
        const surf = env2.passesFor(context).prepareSurfaces(fakeStagingOf(rev));
        for (let i: number = 0; i < rev.length; ++i) {
          const rig = rev[i]!;
          const body = surf.bodies[i] as unknown as SurfaceBody;
          const gotLines = body.lines();
          const directLines = AutoMovieKinematicsSurfacePreparing.lines(rig);
          assert.deepEqual(
            gotLines.map((l) => rig.links[l.link]!.id),
            directLines.map((l) => rig.links[l.link]!.id),
          );
          body.gaps();
        }
      });
      assert.equal(env2.executes.get("stagingCompilation.canonicalLines") ?? 0, 0);
      assert.equal(env2.executes.get("stagingCompilation.lines") ?? 0, 0);
      assert.equal(env2.executes.get("stagingCompilation.gaps") ?? 0, 0);
    } finally {
      env1.db.close();
      env2.db.close();
      shared.close();
    }
  });
});
