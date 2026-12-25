import type {
  IAutoMovieCompilerRecords,
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import {
  AutoMovieKinematicsApproachLaying,
  AutoMovieKinematicsPoseSolve,
  AutoMovieKinematicsReach,
  AutoMovieKinematicsStagingOpening,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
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
});
