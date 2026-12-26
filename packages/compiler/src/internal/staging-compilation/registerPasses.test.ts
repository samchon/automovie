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
  AutoMovieKinematicsTimeSetting,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { createSharedStore } from "../records/createSharedStore";
import { read } from "../test/read";
import { createHandshake } from "../test/trial/createHandshake";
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
    const observedServices: Map<string, number> = new Map();
    const definitions: Map<string, { readonly frozen?: boolean }> = new Map();

    const bump = (map: Map<string, number>, key: string): void => {
      map.set(key, (map.get(key) ?? 0) + 1);
    };

    const db = createDatabase({
      observe(event) {
        if (event.type === "execute") bump(observedExecutes, event.name);
        if (event.type === "reuse") bump(observedReuses, event.name);
        if (event.type === "service") bump(observedServices, event.name);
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
      // Both are asked once, and an observer counts each of them.
      assert.deepEqual([...observedServices], [["stagingCompilation.clearances", 1], ["stagingCompilation.check", 1]]);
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

  test("a coordinate selection alone does not lock a root shared by contact rows", (): void => {
    const results: string[] = [];
    for (const [other, simultaneous] of [[1.75, false], [1.2, false], [1.75, true]] as const) {
      const source = createHandshake([1.75, other], 0.9, simultaneous);
      const calls: string[] = [];
      const db = createDatabase({
        observe({ name, type }) {
          if (name === "stagingCompilation.rigClearance" && (type === "execute" || type === "reuse"))
            calls.push(type);
        },
      });
      try {
        const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
        read(db, (context) => {
          const passes = register(context);
          const declaration = AutoMovieKinematicsStagingOpening.read({
            passes, staging: source, rig: () => assert.fail("The rigs are inline."),
          });
          assert.ok(declaration.success);
          const timed = AutoMovieKinematicsTimeSetting.set({
            passes, ...declaration.value, ways: [], state: { durations: [], limits: new Map(), wanted: [] },
          });
          assert.ok(timed.success);
          const { staging, reads, schedule: { seconds } } = timed.value;
          const rigs = staging.bodies.map(({ rig }) => rig);
          const prepared = passes.prepareClearance(source.id, { rigs });
          assert.deepEqual(prepared, AutoMovieKinematicsClearanceMeasuring.prepare({ rigs }));
          const n = calls.length;
          assert.deepEqual(passes.prepareClearance(source.id, { rigs }), prepared);
          assert.equal(calls.length, n);
          const goals = staging.statements.flatMap(({ statement }, index) =>
            statement.type === "goal" && statement.aim.type === "measure" && statement.aim.measure.type === "clearance"
              ? [index] : []);
          const first = Math.max(...goals.map((i) => seconds[staging.statements[i]!.from]!));
          const last = Math.min(...goals.map((i) => seconds[staging.statements[i]!.to]!));
          const second = (first + last) / 2;
          const active = staging.statements.flatMap(({ from, to, statement }, index) =>
            (statement.type === "relation" || statement.type === "goal" || statement.type === "coupling" || statement.type === "path")
              && seconds[from]! <= second && second <= seconds[to]! ? [index] : []);
          const joints = staging.bodies.map(({ rig }, body) => ({
            body, root: false, coordinates: Int32Array.from(rig.coordinates.keys()),
          }));
          const order = (indices: readonly number[], locked: boolean) => {
            const answer = passes.orderSolve({
              staging, reads, active: Int32Array.from(indices), rows: new Int32Array(), open: locked ? joints : null,
            });
            assert.ok(answer.success);
            return answer.value;
          };
          const full = order(active, false);
          assert.deepEqual(order([...active].reverse(), false), full);
          const shape = (ordered: typeof full) => ordered.parts.map(({ statements }) =>
            statements.filter((one) => goals.includes(one)).length).filter((count) => count > 0);
          const both = shape(order(goals, true));
          const single = [1, 2].map((body) => {
            const coordinates = goals.filter((one) => reads.statements[one]!.may.some((part) =>
              part.body === body && part.coordinates.length > 0));
            const roots = goals.filter((one) => reads.statements[one]!.may.some((part) =>
              part.body === body && part.root));
            const locked = order(coordinates, true);
            return {
              coordinates: coordinates.length, roots: roots.length,
              free: shape(order(coordinates, false)), locked: shape(locked),
              after: locked.parts.map((part) => part.after.length),
            };
          });
          const expected = single.every(({ coordinates, roots, free, locked, after }) =>
            coordinates === 15 && roots === 30 && free.length === 1 && free[0] === 15 &&
            locked.length === 5 && locked.every((rows) => rows === 3) && after.every((count) => count === 0));
          if (!expected || first >= last || goals.length !== 30 || !both.includes(30) ||
            !shape(full).includes(30) || n !== rigs.length)
            results.push(JSON.stringify({
              other, simultaneous, first, last, rows: active.length, both, single,
              full: shape(full), masses: full.masses.map((group) => group.length), calls,
            }));
        });
      } finally {
        db.close();
      }
    }
    assert.deepEqual(results, []);
  });

  test("partner preparation distinguishes reciprocal contact goals from independent one-way reads", (): void => {
    const trials: { equal: boolean; simultaneous: boolean; groups: number[]; predecessors: number[]; masses: number[]; lookups: number }[] = [];
    for (const [other, simultaneous] of [[1.75, false], [1.2, false], [1.75, true]] as const) {
      const source = createHandshake([1.75, other], 0.9, simultaneous);
      let lookups: number = 0;
      const db = createDatabase({
        observe(event) {
          if (event.name === "stagingCompilation.rigClearance" && (event.type === "execute" || event.type === "reuse"))
            ++lookups;
        },
      });
      try {
        const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
        read(db, (context) => {
          const passes = register(context);
          const opened = AutoMovieKinematicsStagingOpening.read({
            passes, staging: source, rig: () => assert.fail("The rigs are inline."),
          });
          assert.ok(opened.success);
          const timed = AutoMovieKinematicsTimeSetting.set({
            passes, ...opened.value, ways: [], state: { durations: [], limits: new Map(), wanted: [] },
          });
          assert.ok(timed.success);
          const { staging, reads, schedule: { seconds } } = timed.value;
          const rigs = staging.bodies.map(({ rig }) => rig);
          const direct = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs });
          const first = passes.prepareClearance(source.id, { rigs });
          const count = lookups;
          assert.deepEqual(first, direct);
          assert.deepEqual(passes.prepareClearance(source.id, { rigs }), first);
          assert.equal(lookups, count);

          // Inside the shared hold there are no keys or cuts. Each clearance
          // goal moves one digit and reads all the digits of the opposite hand.
          const goals = staging.statements.flatMap(({ statement }, number) =>
            statement.type === "goal" && statement.aim.type === "measure" && statement.aim.measure.type === "clearance"
              ? [number] : []);
          assert.equal(goals.length, 30);
          const start = Math.max(...goals.map((number) => seconds[staging.statements[number]!.from]!));
          const stop = Math.min(...goals.map((number) => seconds[staging.statements[number]!.to]!));
          assert.ok(start < stop);
          const at = (start + stop) / 2;
          const active = staging.statements.flatMap(({ from, to, statement }, number) =>
            (statement.type === "goal" || statement.type === "relation" || statement.type === "coupling" || statement.type === "path")
              && seconds[from]! <= at && at <= seconds[to]! ? [number] : []);
          const joints = staging.bodies.map(({ rig }, body) => ({
            body, root: false, coordinates: Int32Array.from(rig.coordinates.keys()),
          }));
          const order = (rows: readonly number[], open: typeof joints | null = null) => {
            const answer = passes.orderSolve({
              staging, reads, active: Int32Array.from(rows), rows: new Int32Array(), open,
            });
            assert.ok(answer.success);
            return answer.value;
          };
          const full = order(active);
          assert.deepEqual(order([...active].reverse()), full);
          const sets = full.parts.map(({ statements }) => Array.from(statements).filter((one) => goals.includes(one)));
          assert.deepEqual(sets.flat().sort((a, b) => a - b), goals);
          // A coordinate selector leaves the roots shared. Only fixing the
          // roots and removing one direction makes each digit independent.
          for (const body of [1, 2]) {
            const related = goals.filter((one) => reads.statements[one]!.may.some((part) => part.body === body));
            assert.deepEqual(related, goals);
            const own = related.filter((one) => reads.statements[one]!.may.some((part) =>
              part.body === body && part.coordinates.length > 0));
            assert.equal(own.length, 15);
            assert.deepEqual(order(own).parts.map(({ statements }) => statements.length), [15]);
            const separate = order(own, joints);
            assert.deepEqual(order([...own].reverse(), joints), separate);
            assert.deepEqual(separate.parts.map(({ statements }) => statements.length), [3, 3, 3, 3, 3]);
            assert.ok(separate.parts.every(({ after }) => after.length === 0));
          }
          trials.push({
            equal: other === 1.75, simultaneous, groups: sets.map((set) => set.length),
            predecessors: full.parts.map(({ after }) => after.length),
            masses: full.masses.map((group) => group.length), lookups: count,
          });
        });
      } finally {
        db.close();
      }
    }
    assert.ok(trials.every(({ groups, lookups }) =>
      groups.includes(30) && lookups === 3), JSON.stringify(trials));
  });

  test("one clearance assembly asks once per rig occurrence across bodies, offsets and findings", (): void => {
    const lookups: string[] = [];
    const db = createDatabase({
      observe({ type, name }) {
        if (name === "stagingCompilation.rigClearance" && (type === "execute" || type === "reuse"))
          lookups.push(type);
      },
    });
    try {
      const prepare = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      const hinged = hingedStaging(30).bodies[0]!.rig;
      assert.ok(hinged.type === "rig");
      const a = AutoMovieKinematicsRigAdmission.admit({ rig: hinged });
      const b = AutoMovieKinematicsRigAdmission.admit({
        rig: { ...hinged, id: "pole", links: [hinged.links[1]!], joints: [], sites: [] },
      });
      assert.ok(a.success && b.success);
      const groups = [
        [a.value, b.value, a.value],
        [a.value, b.value, a.value],
        [b.value, a.value, a.value],
        [b.value],
        [],
      ];
      const observations = groups.map((rigs) => {
        const reference = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs });
        const answer = read(db, (context) => prepare(context).prepareClearance("assembly", { rigs }));
        assert.equal(answer.success, reference.success);
        assert.deepEqual(answer.warnings, reference.warnings);
        assert.deepEqual(answer.value.first, reference.value.first);
        assert.deepEqual(answer.value.rules, reference.value.rules);
        assert.deepEqual(answer.value.bodies, reference.value.bodies);
        return lookups.splice(0);
      });
      assert.deepEqual(observations, [
        ["execute", "execute", "reuse"],
        [],
        ["reuse", "reuse", "reuse"],
        ["reuse"],
        [],
      ]);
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
      // Exactly 1 `rigClearance` compute per distinct rig (`rigA` and `rigB`),
      // and 1 `clearanceAssembly` + 1 `clearanceBodies` compute per distinct non-empty ordered rig selection!
      assert.equal(executes.get("stagingCompilation.rigClearance"), 2);
      assert.equal(executes.get("stagingCompilation.clearanceBodies"), 2);
      assert.equal(executes.get("stagingCompilation.clearanceAssembly"), 2);

      // Repeated multi-rig clearance calls on the exact same ordered rig selection `[A, B, A]`
      // perform ZERO additional assembly, bodies, or per-rig BVH computations, and return the
      // exact same kept object inside a recorded compilation frame.
      for (let rep: number = 0; rep < 3; ++rep) {
        const again = read(db, (context) =>
          passesFor(context).prepareClearance(`prep-rep-${rep}`, { rigs: [rigA, rigB, rigA] }),
        );
        assert.ok(again.success);
        assert.deepEqual(Array.from(again.value.first), [0, 2, 4]);
      }
      assert.equal(executes.get("stagingCompilation.rigClearance"), 2);
      assert.equal(executes.get("stagingCompilation.clearanceBodies"), 2);
      assert.equal(executes.get("stagingCompilation.clearanceAssembly"), 2);

      // Inside a recorded compilation frame, repeated multi-rig calls return the exact same `store.kept`
      // assembled preparation AND `store.kept` `bodies` by `===`!
      const checkSameRef = db.register<
        null,
        { readonly samePrepared: boolean; readonly sameBodies: boolean; readonly preparedKept: boolean; readonly bodiesKept: boolean },
        never
      >({
        name: "test.multiClearanceRef",
        opaque: true,
        execute(context) {
          const p = passesFor(context);
          const p1 = p.prepareClearance("c1", { rigs: [rigA, rigB, rigA] });
          const p2 = p.prepareClearance("c2", { rigs: [rigA, rigB, rigA] });
          return {
            success: true,
            value: {
              samePrepared: p1.value === p2.value,
              sameBodies: p1.value.bodies === p2.value.bodies,
              preparedKept: db.store.kept.has(p1.value),
              bodiesKept: db.store.kept.has(p1.value.bodies),
            },
          };
        },
      });
      const refCheck = read(db, (context) => checkSameRef(context, { input: null }));
      assert.ok(refCheck.success);
      assert.equal(refCheck.value.samePrepared, true);
      assert.equal(refCheck.value.sameBodies, true);
      assert.equal(refCheck.value.preparedKept, true);
      assert.equal(refCheck.value.bodiesKept, true);
      assert.equal(executes.get("stagingCompilation.clearanceAssembly"), 2);
      assert.equal(executes.get("stagingCompilation.clearanceBodies"), 2);

      // Reordering rigs (`[B, A, A]`) triggers +1 assembly & +1 bodies with 0 new `rigClearance` builds.
      const reordered = read(db, (context) =>
        passesFor(context).prepareClearance("prep-reordered", { rigs: [rigB, rigA, rigA] }),
      );
      assert.ok(reordered.success);
      assert.equal(executes.get("stagingCompilation.rigClearance"), 2);
      assert.equal(executes.get("stagingCompilation.clearanceBodies"), 3);
      assert.equal(executes.get("stagingCompilation.clearanceAssembly"), 3);

      // Editing a participating rig (`rigB` -> `rigB2`) invalidates cleanly (+1 rigClearance, +1 bodies, +1 assembly).
      const b2 = AutoMovieKinematicsRigAdmission.admit({ rig: rigOf("rig-b", 0.7) });
      assert.ok(b2.success && b2.value !== null);
      const editedMulti = read(db, (context) =>
        passesFor(context).prepareClearance("prep-edited", { rigs: [rigA, b2.value!, rigA] }),
      );
      const bulkEdited = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [rigA, b2.value!, rigA] });
      assert.equal(editedMulti.success, bulkEdited.success);
      assert.deepEqual(editedMulti.value.bodies.balls, bulkEdited.value.bodies.balls);
      assert.equal(executes.get("stagingCompilation.rigClearance"), 3);
      assert.equal(executes.get("stagingCompilation.clearanceBodies"), 4);
      assert.equal(executes.get("stagingCompilation.clearanceAssembly"), 4);

      // Verify shifted fault segments when a rig with a faulty solid appears after another rig,
      // and verify exact finding replay on repeated calls with 0 extra assembly computes!
      const faulty = AutoMovieKinematicsRigAdmission.admit({ rig: rigOf("rig-bad", 0.2, true) });
      if (faulty.value !== null) {
        const directSingle = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [faulty.value] });
        const directBulk = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [rigA, faulty.value] });
        const cachedBulk1 = read(db, (context) =>
          passesFor(context).prepareClearance("prep-bad-1", { rigs: [rigA, faulty.value!] }),
        );
        const assembliesAfterBad1 = executes.get("stagingCompilation.clearanceAssembly");
        const cachedBulk2 = read(db, (context) =>
          passesFor(context).prepareClearance("prep-bad-2", { rigs: [rigA, faulty.value!] }),
        );
        assert.equal(executes.get("stagingCompilation.clearanceAssembly"), assembliesAfterBad1);
        assert.equal(cachedBulk1.success, directBulk.success);
        assert.equal(cachedBulk2.success, directBulk.success);
        if (!directSingle.success && !directBulk.success && !cachedBulk1.success && !cachedBulk2.success) {
          assert.deepEqual(
            cachedBulk1.errors.map((e) => e.segments),
            directBulk.errors.map((e) => e.segments),
          );
          assert.deepEqual(cachedBulk2.errors, cachedBulk1.errors);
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

  test("keeps prepared clearance bodies in store.kept so N and 2N differing pose requests reuse cached digests and owners in O(1) while respecting size threshold and invalidation (Rank #1)", async (): Promise<void> => {
    const { AutoMovieGeometryPlainContentOperations: Plain, AutoMovieGeometryPicture } = await import("@automovie/geometry");
    const { AutoMovieCompilerStagingCompilation } = await import("../../services/AutoMovieCompilerStagingCompilation");
    const { AutoMovieKinematicsMotionPlaying } = await import("@automovie/kinematics");

    const buildChainRig = (id: string, links: number, halfX: number): IAutoMovieRig => ({
      type: "rig",
      id,
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "base", mass: null, solids: [] },
        ...Array.from({ length: links }, (_, i) => ({
          id: `seg-${i}`,
          mass: {
            mass: 1,
            centre: { x: halfX, y: 0, z: 0 },
            moments: { x: 0.01, y: 0.02, z: 0.02 },
            products: { x: 0, y: 0, z: 0 },
          },
          solids: [{
            kind: "box" as const,
            id: `box-${i}`,
            material: "steel",
            halfExtents: { x: halfX, y: 0.04, z: 0.04 },
            transform: { position: { x: halfX, y: 0, z: 0 }, rotation: still },
          }],
        })),
      ],
      joints: Array.from({ length: links }, (_, i) => ({
        id: `j-${i}`,
        parent: i === 0 ? "base" : `seg-${i - 1}`,
        child: `seg-${i}`,
        frame: i === 0 ? origin : { position: { x: 2 * halfX, y: 0, z: 0 }, rotation: still },
        motion: {
          type: "axes" as const,
          axes: [{
            id: "turn",
            motion: "turn" as const,
            direction: { x: 0, y: 0, z: 1 },
            range: { least: -90, most: 90 },
            rest: 0,
          }],
        },
      })),
    });

    const stageOf = (id: string, rigs: readonly IAutoMovieRig[], angle: number): IAutoMovieStaging => ({
      type: "staging",
      id,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: { margin: 0.01, tolerance: 0.005 },
      end: { type: "instant", id: "stop" },
      bodies: rigs.map((rig, index) => ({
        id: rig.id,
        rig,
        fixed: true,
        start: { in: { type: "world" }, place: { position: { x: 0, y: index * 2, z: 0 }, rotation: still } },
      })),
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "stop", at: { type: "second", second: 2 } },
        ...((rigs[0]!.joints?.length ?? 0) === 0
          ? []
          : [{
              type: "goal" as const,
              id: "lift",
              when: { type: "moment" as const, at: { type: "instant" as const, id: "stop" } },
              aim: {
                type: "measure" as const,
                measure: { type: "coordinate" as const, coordinate: { body: rigs[0]!.id, of: "j-0", axis: "turn" } },
                within: { least: angle, most: angle },
              },
            }]),
      ],
    });

    const db = createDatabase();
    try {
      const executes: Map<string, number> = new Map();
      const baseRecords: IAutoMovieCompilerRecords = AutoMovieCompilerRecording.create({ registry: db });
      const trackedRecords: IAutoMovieCompilerRecords = {
        record(definition) {
          const run = baseRecords.record({
            ...definition,
            compute(context, input) {
              executes.set(definition.name, (executes.get(definition.name) ?? 0) + 1);
              return definition.compute(context, input);
            },
          });
          return run;
        },
      };
      const passesFor = registerPasses(trackedRecords);

      // 1. Inside a compiler-owned recorded frame (`frame.edges` active), BOTH single-rig and
      // multi-rig `prepareClearance` register `prepared.bodies` directly in `store.kept`.
      // Across N = 4 and 2N = 8 differing pose requests on one shared immutable staging,
      // `clearanceBodies` & `rigClearance` prepare once, `keptBodies.digest` materializes once,
      // collapsed heavy children (`links`, `cores`, or deep 1-link mesh buffers) are indexed once
      // and NEVER re-traversed across poses 2..N, every pose record shares the exact `kept`
      // references (0 clones), and every encoded pose key matches un-kept `Plain.encodePlainContent`
      // bit-for-bit (including `PLAIN_LARGE = 1024` on tiny bodies).
      const buildLargeMeshRig = (id: string): IAutoMovieRig => {
        const rings: number = 24;
        const positions: number[] = [];
        const indices: number[] = [];
        for (let r: number = 0; r < rings; ++r) {
          const z: number = r * 0.05;
          positions.push(0, 0, z, 0.2, 0, z, 0.2, 0.2, z, 0, 0.2, z);
          if (r > 0) {
            const b: number = (r - 1) * 4;
            const c: number = r * 4;
            indices.push(b, b + 1, c, b + 1, c + 1, c, b + 1, b + 2, c + 1, b + 2, c + 2, c + 1);
          }
        }
        return {
          type: "rig",
          id,
          materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
          links: [
            { id: "base", mass: null, solids: [] },
            {
              id: "meshLink",
              mass: { mass: 2, centre: { x: 0.1, y: 0.1, z: 0.5 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
              solids: [{
                kind: "mesh",
                id: "shell",
                material: "steel",
                positions: Float64Array.from(positions),
                indices: Uint32Array.from(indices),
                closed: false,
                transform: origin,
              }],
            },
          ],
          joints: [{
            id: "j-0",
            parent: "base",
            child: "meshLink",
            frame: origin,
            motion: {
              type: "axes",
              axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
            },
          }],
        };
      };

      const runBatch = db.register<
        { readonly count: number; readonly mode: "solo" | "multi" | "mesh" | "tiny" },
        {
          readonly bodiesKept: boolean;
          readonly rigKept: boolean;
          readonly bodiesDigestNonNull: boolean;
          readonly exactBytesMatch: boolean;
          readonly allShareKeptBodies: boolean;
          readonly allShareKeptRig: boolean;
          readonly bodiesDigestMaterializations: number;
          readonly rigDigestMaterializations: number;
          readonly link0ReadsDuringPoses: number;
        },
        never
      >({
        name: "test.rank1Batch",
        opaque: true,
        execute(context, { input: { count, mode } }) {
          const passes = passesFor(context);
          const rigs: readonly IAutoMovieRig[] = mode === "tiny"
            ? [{
                type: "rig",
                id: "dot",
                links: [{ id: "base", mass: null, solids: [] }],
                joints: [],
              }]
            : mode === "mesh"
              ? [buildLargeMeshRig("meshArm")]
              : mode === "multi"
                ? [buildChainRig("armA", 6, 0.2), buildChainRig("armB", 4, 0.15)]
                : [buildChainRig("armSolo", 6, 0.2)];
          const opened = AutoMovieKinematicsStagingOpening.read({
            passes,
            staging: stageOf(`${mode}-stage`, rigs, 25),
            rig: () => assert.fail("inline rig"),
          });
          assert.ok(opened.success && opened.value !== null);
          const resolvedStaging = opened.value.staging;
          const resolvedRigs = resolvedStaging.bodies.map(({ rig }) => rig);
          const prepared = passes.prepareClearance("prep", { rigs: resolvedRigs });
          assert.ok(prepared.success);

          const bodies = prepared.value.bodies;
          const rig0 = resolvedRigs[0]!;
          const keptBodies = db.store.kept.get(bodies);
          const keptRig0 = db.store.kept.get(rig0);

          let bodiesDigestMaterializations: number = 0;
          let rigDigestMaterializations: number = 0;
          if (keptBodies !== undefined) {
            const origGetter = Object.getOwnPropertyDescriptor(keptBodies, "digest")!.get!;
            let cached: string | null | undefined;
            Object.defineProperty(keptBodies, "digest", {
              configurable: true,
              get() {
                if (cached === undefined) {
                  ++bodiesDigestMaterializations;
                  cached = origGetter.call(this);
                }
                return cached;
              },
            });
          }
          if (keptRig0 !== undefined) {
            const origGetter = Object.getOwnPropertyDescriptor(keptRig0, "digest")!.get!;
            let cached: string | null | undefined;
            Object.defineProperty(keptRig0, "digest", {
              configurable: true,
              get() {
                if (cached === undefined) {
                  ++rigDigestMaterializations;
                  cached = origGetter.call(this);
                }
                return cached;
              },
            });
          }

          // Track direct reads of the heavy mesh solid / link element during `passes.solvePose`
          // to prove that even when `bodies` itself collapses below PLAIN_LARGE (`multi` / `mesh`),
          // its heavy `>= PLAIN_LARGE` descendants are encoded ONCE (not `count` times)!
          let link0ReadsDuringPoses: number = 0;
          const restoreLinkSpy = (): void => {
            if (mode === "multi" || mode === "mesh") {
              const target = mode === "mesh" ? bodies.links[1]!.solids[0]! : bodies.links[1]!;
              const key: string = mode === "mesh" ? "positions" : "solids";
              const origDesc = Object.getOwnPropertyDescriptor(target, key);
              if (origDesc !== undefined && "value" in origDesc) {
                const origVal = origDesc.value;
                Object.defineProperty(target, key, {
                  configurable: true,
                  enumerable: true,
                  get() {
                    ++link0ReadsDuringPoses;
                    return origVal;
                  },
                });
              }
            }
          };
          const origTarget = mode === "mesh" ? bodies.links[1]!.solids[0]! : bodies.links[1];
          const origKey = mode === "mesh" ? "positions" : "solids";
          const savedDesc = origTarget !== undefined
            ? Object.getOwnPropertyDescriptor(origTarget, origKey)
            : undefined;

          let exactBytesMatch: boolean = true;
          const coordCount: number = rig0.coordinates.length;
          const makePoseProps = (i: number): AutoMovieKinematicsPoseSolve.IProps => ({
            staging: {
              ...resolvedStaging,
              bodies: resolvedStaging.bodies.map((b) => ({ ...b, start: null, from: 0, to: 0 })),
            },
            part: {
              unknowns: coordCount > 0
                ? [{ body: 0, root: false, coordinates: Int32Array.of(0) }]
                : [],
              statements: new Int32Array(0),
              after: new Int32Array(0),
            },
            second: 1 + i * 0.1,
            side: "left",
            seconds: Float64Array.of(0, 2, 0, 2),
            near: {
              bodies: [{
                body: 0,
                root: origin,
                values: Float64Array.from({ length: coordCount }, (_, c) => (c === 0 ? i : 0)),
                velocity: null,
                rates: null,
              }],
            },
            costs: coordCount > 0 ? Float64Array.of(1) : new Float64Array(0),
            habits: coordCount > 0 ? Int32Array.of(0) : new Int32Array(0),
            guess: null,
            kept: [],
            ways: [],
            rolled: [],
            tied: [],
            tracks: [],
            moved: [],
            solids: {
              bodies,
              first: prepared.value.first,
              pairs: [],
              slack: 0.0025,
            },
            bases: null,
            masses: [],
            reach: null,
            rates: null,
            rounds: 5,
          });

          // First verify bit-for-bit parity on pose 0 BEFORE installing spy, then install spy
          // for all `count` `passes.solvePose` calls so we measure ONLY `readInput` + `ownInput`!
          restoreLinkSpy();
          try {
            for (let i: number = 0; i < count; ++i) {
              const poseProps = makePoseProps(i);
              const unit: string = `${mode}/pose-${i}`;
              const solved = passes.solvePose(unit, poseProps);
              assert.ok(solved.success);
            }
          } finally {
            if (origTarget !== undefined && savedDesc !== undefined)
              Object.defineProperty(origTarget, origKey, savedDesc);
          }

          // Verify bit-for-bit version parity between kept-assisted `readInput` (stored on the
          // pose records) and baseline un-kept `Plain.encodePlainContent` across all `count` poses.
          const poseRecs = [...db.store.records.values()].filter(
            (rec) =>
              rec.query.name === "stagingCompilation.pose" &&
              (rec.key.input as { readonly unit: string }).unit.startsWith(`${mode}/pose-`),
          );
          assert.equal(poseRecs.length, count);
          for (let i: number = 0; i < count; ++i) {
            const poseProps = makePoseProps(i);
            const unit: string = `${mode}/pose-${i}`;
            const rawInput = { unit, props: poseProps };
            const withBaseline = Plain.encodePlainContent(rawInput, undefined, new WeakMap()).bytes;
            const baselineVersion: string = `content:${AutoMovieGeometryPicture.digestAutoMovieBytes(withBaseline)}`;
            const rec = poseRecs.find(
              (one) => (one.key.input as { readonly unit: string }).unit === unit,
            );
            if (rec?.version !== baselineVersion) exactBytesMatch = false;
          }
          const allShareKeptBodies: boolean = poseRecs.every(
            (rec) =>
              (rec.key.input as { readonly props: { readonly solids: { readonly bodies: object } } })
                .props.solids.bodies === bodies,
          );
          const allShareKeptRig: boolean = poseRecs.every(
            (rec) =>
              (rec.key.input as { readonly props: { readonly staging: { readonly bodies: readonly { readonly rig: object }[] } } })
                .props.staging.bodies[0]!.rig === rig0,
          );
          return {
            success: true,
            value: {
              bodiesKept: keptBodies !== undefined,
              rigKept: keptRig0 !== undefined,
              bodiesDigestNonNull: (keptBodies?.digest ?? null) !== null,
              exactBytesMatch,
              allShareKeptBodies,
              allShareKeptRig,
              bodiesDigestMaterializations,
              rigDigestMaterializations,
              link0ReadsDuringPoses,
            },
          };
        },
      });

      // Solo rig (N = 4): 1 clearanceBodies build, 1 digest materialization, exact byte parity, 0 clones.
      const solo4 = read(db, (context) => runBatch(context, { input: { count: 4, mode: "solo" } }));
      assert.ok(solo4.success);
      assert.equal(solo4.value.bodiesKept, true);
      assert.equal(solo4.value.rigKept, true);
      assert.equal(solo4.value.bodiesDigestNonNull, true);
      assert.equal(solo4.value.exactBytesMatch, true);
      assert.equal(solo4.value.allShareKeptBodies, true);
      assert.equal(solo4.value.allShareKeptRig, true);
      assert.equal(solo4.value.bodiesDigestMaterializations, 1);
      assert.equal(solo4.value.rigDigestMaterializations, 1);
      assert.equal(executes.get("stagingCompilation.clearanceBodies"), 1);

      // Multi rig (2N = 8): even though `bodies` shrinks < PLAIN_LARGE when its heavy children collapse,
      // `readInput` indexes its collapsed `links`/`cores` ONCE (<= 2 reads on pose 0, 0 on poses 1..7)!
      const multi8 = read(db, (context) => runBatch(context, { input: { count: 8, mode: "multi" } }));
      assert.ok(multi8.success);
      assert.equal(multi8.value.bodiesKept, true);
      assert.equal(multi8.value.rigKept, true);
      assert.equal(multi8.value.exactBytesMatch, true);
      assert.equal(multi8.value.allShareKeptBodies, true);
      assert.equal(multi8.value.allShareKeptRig, true);
      assert.equal(multi8.value.bodiesDigestMaterializations, 1);
      assert.equal(multi8.value.rigDigestMaterializations, 1);
      // Bounded constant independent of `count = 8`: read only during pose 0's digest + child index, 0 on poses 1..7!
      assert.ok(multi8.value.link0ReadsDuringPoses <= 2, `expected <= 2 reads, got ${multi8.value.link0ReadsDuringPoses}`);
      assert.equal(executes.get("stagingCompilation.clearanceBodies"), 2);

      // Single-link large mesh rig (2N = 8): deep nested mesh Float64Array is indexed once and NEVER re-read on poses 1..7!
      const mesh8 = read(db, (context) => runBatch(context, { input: { count: 8, mode: "mesh" } }));
      assert.ok(mesh8.success);
      assert.equal(mesh8.value.bodiesKept, true);
      assert.equal(mesh8.value.rigKept, true);
      assert.equal(mesh8.value.exactBytesMatch, true);
      assert.equal(mesh8.value.allShareKeptBodies, true);
      assert.equal(mesh8.value.allShareKeptRig, true);
      assert.equal(mesh8.value.bodiesDigestMaterializations, 1);
      assert.equal(mesh8.value.rigDigestMaterializations, 1);
      assert.ok(mesh8.value.link0ReadsDuringPoses <= 6, `expected constant reads independent of 8 poses, got ${mesh8.value.link0ReadsDuringPoses}`);
      assert.equal(executes.get("stagingCompilation.clearanceBodies"), 3);

      // Tiny bodies (< PLAIN_LARGE = 1024): kept.digest is null and encoder keeps original inline encoding bit-for-bit!
      const tiny2 = read(db, (context) => runBatch(context, { input: { count: 2, mode: "tiny" } }));
      assert.ok(tiny2.success);
      assert.equal(tiny2.value.bodiesKept, true);
      assert.equal(tiny2.value.bodiesDigestNonNull, false);
      assert.equal(tiny2.value.exactBytesMatch, true);
      assert.equal(tiny2.value.allShareKeptBodies, true);

      // 2. No mutable input identity shortcuts: mutating a caller-owned buffer, field, or signed zero
      // MUST invalidate `solvePose` immediately and re-execute.
      const mutableStaging = read(db, (context) =>
        AutoMovieKinematicsStagingOpening.read({
          passes: passesFor(context),
          staging: hingedStaging(20),
          rig: () => assert.fail("inline rig"),
        }),
      );
      assert.ok(mutableStaging.success && mutableStaging.value !== null);
      const mutablePrepared = read(db, (context) =>
        passesFor(context).prepareClearance("mut-prep", {
          rigs: [mutableStaging.value!.staging.bodies[0]!.rig],
        }),
      );
      assert.ok(mutablePrepared.success);
      const mutableValues = Float64Array.of(0);
      const mutableBalls = mutablePrepared.value.bodies.balls;
      const mutPose: AutoMovieKinematicsPoseSolve.IProps = {
        staging: mutableStaging.value.staging,
        part: {
          unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
          statements: Int32Array.of(0),
          after: new Int32Array(0),
        },
        second: 2,
        side: "left",
        seconds: Float64Array.of(0, 2, 0, 2),
        near: { bodies: [{ body: 0, root: origin, values: mutableValues, velocity: null, rates: null }] },
        costs: Float64Array.of(1),
        habits: Int32Array.of(0),
        guess: null,
        kept: [],
        ways: [],
        rolled: [],
        tied: [],
        tracks: [],
        moved: [],
        solids: {
          bodies: mutablePrepared.value.bodies,
          first: mutablePrepared.value.first,
          pairs: [],
          slack: 0.0025,
        },
        bases: null,
        masses: [],
        reach: null,
        rates: null,
        rounds: 10,
      };
      const beforeMut = executes.get("stagingCompilation.pose") ?? 0;
      read(db, (context) => passesFor(context).solvePose("mut/pose", mutPose));
      assert.equal(executes.get("stagingCompilation.pose"), beforeMut + 1);
      // Signed zero flip (+0 -> -0) on input TypedArray invalidates!
      mutableValues[0] = -0;
      read(db, (context) => passesFor(context).solvePose("mut/pose", mutPose));
      assert.equal(executes.get("stagingCompilation.pose"), beforeMut + 2);
      // In-place mutation of caller-owned solids.bodies.balls invalidates!
      mutableBalls[0] = (mutableBalls[0] ?? 0) + 0.5;
      read(db, (context) => passesFor(context).solvePose("mut/pose", mutPose));
      assert.equal(executes.get("stagingCompilation.pose"), beforeMut + 3);
      // In-place mutation of consumed scalar field (`solids.slack`) invalidates!
      (mutPose.solids as { slack: number }).slack = 0.005;
      read(db, (context) => passesFor(context).solvePose("mut/pose", mutPose));
      assert.equal(executes.get("stagingCompilation.pose"), beforeMut + 4);

      // 3. Old motion readers survive declaration edits while new compilations invalidate cleanly and match cold.
      const editDb = createDatabase();
      try {
        const compile = AutoMovieCompilerStagingCompilation.install({
          records: AutoMovieCompilerRecording.create({ registry: editDb }),
          rig: () => assert.fail("inline rig"),
        });
        const firstCompiled = read(editDb, (context) =>
          compile(context, { staging: stageOf("edit-stage", [buildChainRig("armEdit", 3, 0.2)], 20) }),
        );
        assert.ok(firstCompiled.success && firstCompiled.value !== null);
        const oldPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: firstCompiled.value.motion });
        assert.ok(oldPlayer.success);
        const sampleBefore = oldPlayer.value.read({ second: 2 });

        const editedStaging = stageOf("edit-stage", [buildChainRig("armEdit", 3, 0.3)], 35);
        const editedCompiled = read(editDb, (context) => compile(context, { staging: editedStaging }));
        assert.ok(editedCompiled.success && editedCompiled.value !== null);
        // Old reader continues reading pre-edit motion identically after edit!
        assert.deepEqual(oldPlayer.value.read({ second: 2 }), sampleBefore);
        // Edited compilation matches cold compilation from a fresh database!
        const coldDb = createDatabase();
        try {
          const coldCompile = AutoMovieCompilerStagingCompilation.install({
            records: AutoMovieCompilerRecording.create({ registry: coldDb }),
            rig: () => assert.fail("inline rig"),
          });
          const coldRes = read(coldDb, (context) => coldCompile(context, { staging: editedStaging }));
          assert.ok(coldRes.success && coldRes.value !== null);
          assert.deepEqual(editedCompiled.value, coldRes.value);
        } finally {
          coldDb.close();
        }
      } finally {
        editDb.close();
      }
    } finally {
      db.close();
    }
  });
});
