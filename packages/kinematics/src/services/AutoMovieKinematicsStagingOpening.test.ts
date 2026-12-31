import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagedState,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsFindingPlacing } from "./AutoMovieKinematicsFindingPlacing";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsStagingOpening } from "./AutoMovieKinematicsStagingOpening";
import { AutoMovieKinematicsStagingReading } from "./AutoMovieKinematicsStagingReading";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

const PASSES = {
  admitRig: (_id: string, props: AutoMovieKinematicsRigAdmission.IProps) =>
    AutoMovieKinematicsRigAdmission.admit(props),
  readStaging: (_id: string, props: AutoMovieKinematicsStagingReading.IProps) =>
    AutoMovieKinematicsStagingReading.read(props),
  findReads: (_id: string, props: AutoMovieKinematicsStatementReads.IProps) =>
    AutoMovieKinematicsStatementReads.find(props),
  tell: (_finding: unknown): void => {},
};

describe("AutoMovieKinematicsStagingOpening", (): void => {
  test("read, goOn, start, declareRigs, silence, and adopt work across unrelated rigs, scales, and orientations", (): void => {
    const rot = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: Math.PI / 4, z: 0 });
    for (const staging of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const opened = acceptStaged(AutoMovieKinematicsStagingOpening.read({
        passes: PASSES,
        staging,
        rig: () => ({ success: false, value: null, errors: [] }),
      }));
      assert.equal(opened.staging.bodies.length, staging.bodies.length);
      assert.equal(opened.reads.statements.length, opened.staging.statements.length);

      // silence with empty set returns identical staging; silencing last statement updates reads.
      const same = AutoMovieKinematicsStagingOpening.silence(
        PASSES,
        { staging: opened.staging, reads: opened.reads },
        new Set<number>(),
      );
      assert.equal(same.staging, opened.staging);
      if (opened.staging.statements.length > 2) {
        let reads = 0;
        const silent = AutoMovieKinematicsStagingOpening.silence(
          { ...PASSES, findReads: (id, props) => {
            ++reads;
            return PASSES.findReads(id, props);
          } },
          { staging: opened.staging, reads: opened.reads },
          new Set<number>([opened.staging.statements.length - 1]),
        );
        assert.equal(silent.staging.statements.length, opened.staging.statements.length);
        assert.equal(reads, 1);
        const muted = silent.staging.statements.at(-1)!;
        assert.equal(muted.statement.type, "instant");
        assert.equal(muted.statement.id, opened.staging.statements.at(-1)!.statement.id);
        assert.deepEqual(muted.frames, []);
        assert.equal(muted.bodies.length, 0);
      }

      const units: string[] = [];
      const silence = (...indices: number[]) => AutoMovieKinematicsStagingOpening.silence(
        { ...PASSES, findReads: (id, props) => {
          units.push(id);
          return PASSES.findReads(id, props);
        } },
        opened,
        new Set(indices),
      );
      const last = opened.staging.statements.length - 1;
      assert.ok(last > 0);
      const first = silence(0);
      const both = silence(last, 0);
      assert.notEqual(units[0], units[1]);
      assert.deepEqual(silence(0, last, last + 1), both);
      assert.equal(units[1], units[2]);
      assert.deepEqual(silence(0), first);
      assert.equal(units[3], units[0]);
      assert.equal(silence(-1, last + 1).staging, opened.staging);
      assert.equal(units.length, 4);

      // declareRigs returns the same staging when rigs is undefined and substitutes declared rigs otherwise.
      assert.equal(AutoMovieKinematicsStagingOpening.declareRigs({ staging: opened.staging }), opened.staging);
      const declaredRigs: readonly IAutoMovieResolvedRig[] = opened.staging.bodies.map((b) => ({ ...b.rig }));
      const rigs = opened.staging.bodies.map((body) => body.rig);
      assert.equal(AutoMovieKinematicsStagingOpening.declareRigs({ staging: opened.staging, rigs }), opened.staging);
      rigs[0] = declaredRigs[0]!;
      const edited = AutoMovieKinematicsStagingOpening.declareRigs({ staging: opened.staging, rigs });
      assert.equal(edited.bodies[0]!.rig, rigs[0]);
      for (let i = 1; i < rigs.length; ++i) assert.equal(edited.bodies[i], opened.staging.bodies[i]);
      const replaced = AutoMovieKinematicsStagingOpening.declareRigs({ staging: opened.staging, rigs: declaredRigs });
      assert.equal(replaced.bodies.length, declaredRigs.length);
      for (const [i, body] of replaced.bodies.entries()) {
        assert.equal(body.rig, declaredRigs[i]);
        assert.notEqual(body.rig, opened.staging.bodies[i]!.rig);
      }
    }

    // Custom rig with follower pruning across scales & orientations testing adopt, goOn, and start.
    for (const scale of [0.1, 10]) {
      const emptyMass = { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } };
      const rig: IAutoMovieRig = {
        type: "rig",
        id: `hinge-chain-${scale}`,
        links: [
          { id: "root", mass: emptyMass, solids: [] },
          { id: "arm", mass: emptyMass, solids: [] },
          { id: "tip", mass: emptyMass, solids: [] },
        ],
        joints: [
          {
            id: "j1",
            parent: "root",
            child: "arm",
            frame: { position: { x: scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
            },
          },
          {
            id: "j2",
            parent: "arm",
            child: "tip",
            frame: { position: { x: scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }],
            },
          },
        ],
        couplings: [{
          type: "table",
          id: "c1",
          leader: { of: "j1", axis: "turn" },
          follower: { of: "j2", axis: "turn" },
          rows: [{ leader: -90, follower: -45 }, { leader: 90, follower: 45 }],
        }],
      };
      const fullRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
      const prunedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig, keep: ["j1"] }));
      assert.equal(fullRig.links.length, 3);
      assert.equal(prunedRig.links.length, 2);

      const rootPlace = { position: { x: 2 * scale, y: scale, z: -scale }, rotation: rot };
      const swept = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
        rig: prunedRig,
        want: { velocities: true },
        pose: {
          body: 0,
          root: rootPlace,
          values: Float64Array.of(20),
          velocity: { linear: { x: 0.5 * scale, y: 0, z: 0 }, angular: { x: 0, y: 10, z: 0 } },
          rates: Float64Array.of(5),
        },
      }));
      const priorState: IAutoMovieStagedState = {
        bodies: [
          {
            id: "bot",
            rig: prunedRig,
            held: null,
            sample: {
              type: "present",
              values: Float64Array.of(20),
              rates: Float64Array.of(5),
              frames: swept.frames,
              velocities: swept.velocities,
              loose: [],
              looseSpeeds: [],
              cells: [],
            },
          },
          {
            id: "ghost",
            rig: prunedRig,
            held: null,
            sample: { type: "absent" },
          },
        ],
        relations: [],
      };

      // adopt renumbers pruned state back into fullRig (3 links, 2 coordinates: j1=20, j2=10).
      assert.equal(AutoMovieKinematicsStagingOpening.adopt(null, { bot: fullRig }), null);
      // Matching digest returns exact state identity without reading rig links or sweeping.
      let matchingLinkReads = 0;
      const watchedSameRig = { ...prunedRig, get links() { ++matchingLinkReads; return prunedRig.links; } };
      assert.equal(AutoMovieKinematicsStagingOpening.adopt(priorState, { bot: watchedSameRig }), priorState);
      assert.equal(matchingLinkReads, 0);
      const adopted = AutoMovieKinematicsStagingOpening.adopt(priorState, { bot: fullRig });
      assert.ok(adopted !== null);
      const adoptedBot = adopted.bodies[0]!;
      assert.equal(adoptedBot.rig.digest, fullRig.digest);
      assert.ok(adoptedBot.sample.type === "present");
      assert.equal(adoptedBot.sample.values.length, 2);
      assert.ok(Math.abs(adoptedBot.sample.values[0]! - 20) < 1e-9);
      assert.ok(Math.abs(adoptedBot.sample.values[1]! - 10) < 1e-9);
      // Edit and restore parity back to prunedRig matches priorState values.
      const restoredState = AutoMovieKinematicsStagingOpening.adopt(adopted, { bot: prunedRig });
      assert.ok(restoredState !== null && restoredState.bodies[0]!.sample.type === "present");
      assert.ok(Math.abs(restoredState.bodies[0]!.sample.values[0]! - 20) < 1e-9);

      // goOn identifies continuing bodies with matching rig digest and omits field when none match.
      assert.deepEqual(AutoMovieKinematicsStagingOpening.goOn({ bot: fullRig }, adopted), { goesOn: ["bot"] });
      assert.deepEqual(AutoMovieKinematicsStagingOpening.goOn({ other: fullRig }, null), {});

      const unrelated = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
        rig: { ...rig, joints: [], couplings: [], links: [rig.links[0]!] },
      }));
      assert.deepEqual(AutoMovieKinematicsStagingOpening.goOn({ bot: unrelated }, priorState), {});
      for (const count of [8, 16]) {
        const ids = Array.from({ length: count }, (_, index) => String(count - index));
        const bodies = ids.map((id) => ({ ...priorState.bodies[0]!, id }));
        const state = { ...priorState, bodies: [
          ...bodies,
          { ...adoptedBot, partial: true as const },
          priorState.bodies[1]!,
        ] };
        let lookups = 0;
        const rigs: Record<string, IAutoMovieResolvedRig | null> = {};
        for (const id of [...ids, "bot", "ghost"])
          Object.defineProperty(rigs, id, {
            configurable: true,
            get() { ++lookups; return fullRig; },
          });
        const go = () => AutoMovieKinematicsStagingOpening.goOn(rigs, state);
        const original = go();
        assert.deepEqual(original, { goesOn: ids });
        assert.equal(lookups, count);
        Object.defineProperty(rigs, ids[0]!, { value: null });
        assert.deepEqual(go(), { goesOn: ids.slice(1) });
        Object.defineProperty(rigs, ids[0]!, { value: prunedRig });
        assert.deepEqual(go(), original);
        assert.deepEqual(AutoMovieKinematicsStagingOpening.goOn({}, state), {});
      }

      // start extracts world root & coordinates for present bodies and null for absent ones.
      const started = AutoMovieKinematicsStagingOpening.start(adoptedBot);
      assert.ok(started !== null);
      assert.equal(started.values, adoptedBot.sample.values);
      assert.equal(started.rates, adoptedBot.sample.rates);
      assert.ok(Math.abs(started.place.position.x - 2 * scale) < 1e-9 * scale);
      assert.deepEqual(started.place.position, rootPlace.position);
      const { x, y, z, w } = started.place.rotation;
      assert.ok(Math.abs(Math.abs(x * rot.x + y * rot.y + z * rot.z + w * rot.w) - 1) < 1e-12);
      // Zero velocity / absent rates fallback without mutating input sample.
      const noRateStart = AutoMovieKinematicsStagingOpening.start({
        ...adoptedBot,
        sample: { ...adoptedBot.sample, rates: null, velocities: null },
      });
      assert.ok(noRateStart !== null);
      assert.deepEqual(noRateStart.velocity, { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } });
      assert.equal(noRateStart.rates.length, fullRig.coordinates.length);
      assert.equal(AutoMovieKinematicsStagingOpening.start(adopted.bodies[1]!), null);
      assert.deepEqual(AutoMovieKinematicsStagingOpening.start(adoptedBot), started);

      // read with continues accepts a body without a declared start.
      const nextStaging: IAutoMovieStaging = {
        type: "staging",
        id: `cont-${scale}`,
        tolerance: { distance: 1e-3 * scale, angle: 0.1, time: 1e-3 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: [{ id: "bot", rig }],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 1 } },
        ],
      };
      const openedNext = acceptStaged(AutoMovieKinematicsStagingOpening.read({
        passes: PASSES,
        staging: nextStaging,
        continues: priorState,
        rig: () => ({ success: false, value: null, errors: [] }),
      }));
      assert.equal(openedNext.staging.bodies[0]!.start, null);
    }

    // read filters replaced environment obstacles without mutating the shared rig, wraps external rig errors, and preserves first duplicate body.
    const boxSolid = (id: string) => ({
      kind: "box" as const,
      id,
      material: "wood",
      halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const sharedEnvRig: IAutoMovieRig & {
      obstacles: readonly ({ readonly path: readonly string[]; readonly iterations?: readonly number[] } | null)[];
    } = {
      type: "rig",
      id: "room",
      materials: [{ id: "wood" }],
      links: [{ id: "floor", mass: null, solids: [boxSolid("chair-0"), boxSolid("table-0")] }],
      obstacles: [{ path: ["room", "chair"], iterations: [0] }, { path: ["room", "table"] }],
    };
    const propRig: IAutoMovieRig = {
      type: "rig",
      id: "chair-prop",
      materials: [{ id: "wood" }],
      links: [{ id: "seat", mass: null, solids: [boxSolid("seat")] }],
    };
    let admitCount = 0;
    const replacedStaging: IAutoMovieStaging = {
      type: "staging",
      id: "replace-env",
      tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [
        { id: "env", rig: { type: "reference", target: "environment", id: "room" } },
        { id: "chair", rig: propRig, replaces: { path: ["room", "chair"], iterations: [0] } },
        { id: "chair", rig: { type: "reference", target: "model", id: "missing" } },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "end", at: { type: "second", second: 1 } },
      ],
    };
    const readReplaced = AutoMovieKinematicsStagingOpening.read({
      passes: {
        ...PASSES,
        admitRig: (id, props) => { ++admitCount; return PASSES.admitRig(id, props); },
      },
      staging: replacedStaging,
      rig: (ref) => ref.id === "room"
        ? { success: true as const, value: sharedEnvRig }
        : {
            success: false as const,
            value: null,
            errors: [AutoMovieKinematicsFindingPlacing.write({
              kind: "missing",
              segments: ["id"],
              value: ref.id,
              expected: "Known rig",
              reason: "Missing rig.",
              fix: "Declare it.",
            })],
          },
    });
    assert.equal(readReplaced.success, false);
    assert.equal(admitCount, 2);
    assert.equal(sharedEnvRig.links[0]!.solids.length, 2);
    assert.equal(readReplaced.value?.rigs.env?.rig.links[0]!.solids.length, 1);
    assert.equal(readReplaced.value?.rigs.env?.rig.links[0]!.solids[0]!.id, "table-0");
    assert.equal(readReplaced.value?.rigs.chair?.rig.id, "chair-prop");
    assert.ok(readReplaced.errors.some((e) => e.segments.join(".") === "bodies.2.rig" && (e.causes?.length ?? 0) === 1));
  });
});
