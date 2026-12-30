import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsStagingReading } from "./AutoMovieKinematicsStagingReading";

const constantCurve = (
  kind: IAutoMovieStagedCurve["kind"],
  values: readonly number[],
  end: number,
): IAutoMovieStagedCurve => ({
  kind,
  width: values.length as IAutoMovieStagedCurve["width"],
  times: Float64Array.of(0, end),
  coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
});

describe("AutoMovieKinematicsMotionWriting.draft and AutoMovieKinematicsMotionPlaying.whole", (): void => {
  test("draft writes curves, placements, and seconds matching write on unrelated stagings", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const end = 2;
      const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
        ...declared,
        end: { type: "instant", id: "last" },
        statements: [
          { type: "instant", id: "start", location: declared.location, at: { type: "second", second: 0 } },
          { type: "instant", id: "last", location: declared.location, at: { type: "second", second: end } },
        ],
      }));
      const seconds = Float64Array.from(staging.moments, (m, i) => (i === 0 ? 0 : m.second ?? end));
      const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
      const pieces: readonly IAutoMovieResolvedPieces[] = staging.bodies.map((body, index) => {
        const { position, rotation } = declared.bodies[index]?.start?.place ?? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
        return {
          body: index,
          interval: { start: 0, end },
          holder: -1,
          place: constantCurve("place", [position.x, position.y, position.z], end),
          attitude: constantCurve("attitude", [rotation.x, rotation.y, rotation.z, rotation.w], end),
          coordinates: body.rig.coordinates.map(() => null),
          still: Float64Array.from(body.rig.coordinates, (one) => one.rest),
        };
      });
      const written = acceptStaged(AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces, loose: [], events: [] }));
      const drafted = acceptStaged(AutoMovieKinematicsMotionWriting.draft({ staging, schedule, pieces, loose: [], events: [] }));
      assert.equal(drafted.bodies.length, written.bodies.length);
      assert.deepEqual(drafted.interval, written.interval);
      const playW = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: written }));
      const playD = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: drafted }));
      const sW = playW.read({ second: 1, side: "right" });
      const sD = playD.read({ second: 1, side: "right" });
      assert.deepEqual(sD.bodies, sW.bodies);
      for (const motion of [written, drafted]) {
        const selected = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion, bodies: Int32Array.of(0) }));
        for (const second of [0, 0.5, 1, 1.5, 2])
          for (const side of ["left", "right"] as const) {
            const read = { second, side, rates: true };
            const actual = selected.read(read).bodies;
            assert.deepEqual(actual[0], playW.read(read).bodies[0]);
            for (const other of actual.slice(1)) assert.equal(other.type, "absent");
          }
      }
      // When no rig lacks a link, whole returns the same motion object.
      assert.equal(AutoMovieKinematicsMotionPlaying.whole({ motion: written }), written);

      // draft skips digest hashing, group listing, and seam checking compared to write, and matches restore parity.
      assert.equal(drafted.digest, "");
      assert.equal(drafted.groups, undefined);
      assert.ok(written.digest.length > 0);
      const editedPieces = pieces.map((p, i) => (i === 0 ? { ...p, place: constantCurve("place", [5, 0, 0], end) } : p));
      const editedDraft = acceptStaged(AutoMovieKinematicsMotionWriting.draft({ staging, schedule, pieces: editedPieces, loose: [], events: [] }));
      const restoredDraft = acceptStaged(AutoMovieKinematicsMotionWriting.draft({ staging, schedule, pieces, loose: [], events: [] }));
      assert.notDeepEqual(editedDraft.curves, drafted.curves);
      assert.deepEqual(restoredDraft, drafted);
    }
  });

  test("whole restores pruned follower links and plays them from leaders across scales and orientations", (): void => {
    const yaw = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: Math.PI / 3, z: 0 });
    for (const scale of [0.1, 15]) {
      const emptyMass = { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } };
      const rig: IAutoMovieRig = {
        type: "rig",
        id: `follower-rig-${scale}`,
        links: [
          { id: "root", mass: emptyMass, solids: [] },
          { id: "lead", mass: emptyMass, solids: [] },
          { id: "tail", mass: emptyMass, solids: [] },
        ],
        joints: [
          {
            id: "j-lead",
            parent: "root",
            child: "lead",
            frame: { position: { x: scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
            },
          },
          {
            id: "j-tail",
            parent: "lead",
            child: "tail",
            frame: { position: { x: scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }],
            },
          },
        ],
        couplings: [{
          type: "table",
          id: "c-tail",
          leader: { of: "j-lead", axis: "turn" },
          follower: { of: "j-tail", axis: "turn" },
          rows: [{ leader: -90, follower: -45 }, { leader: 90, follower: 45 }],
        }],
      };
      const pruned = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig, keep: ["j-lead"] }));
      assert.equal(pruned.links.length, 2);
      const declared: IAutoMovieStaging = {
        type: "staging",
        id: `whole-${scale}`,
        tolerance: { distance: 1e-3 * scale, angle: 0.1, time: 1e-3 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: [{ id: "arm", rig, start: { in: { type: "world" }, place: { position: { x: scale, y: 0, z: 0 }, rotation: yaw } } }],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 2 } },
        ],
      };
      const staging = acceptStaged(AutoMovieKinematicsStagingReading.read({ staging: declared, rigs: { arm: pruned } }));
      const schedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds: Float64Array.of(0, 2, 0, 2), missed: [] }));
      const pieces: readonly IAutoMovieResolvedPieces[] = [{
        body: 0,
        interval: { start: 0, end: 2 },
        holder: -1,
        place: constantCurve("place", [scale, 0, 0], 2),
        attitude: constantCurve("attitude", [yaw.x, yaw.y, yaw.z, yaw.w], 2),
        coordinates: [constantCurve("scalar", [40], 2)],
        still: Float64Array.of(40),
      }];
      const compact = acceptStaged(AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces, loose: [], events: [] }));
      const cycle: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(40, 4, -4, 0), repeats: { count: 2, rise: Float64Array.of(0) },
      };
      const given = { staging, schedule, pieces: [{ ...pieces[0]!, coordinates: [cycle] }], loose: [] };
      const unannounced = AutoMovieKinematicsMotionWriting.write({ ...given, events: [] });
      assert.ok(!unannounced.success && unannounced.errors.some((error) =>
        error.kind === "conflict" && error.reason.includes("jumps by 8 at 1 s")));
      // Each pass reverses the hinge from -4 to +4 degrees per second at the stop.
      const props = { ...given, events: [{
        second: 1, statement: { path: ["stop"], passes: [] }, kind: "impact" as const,
        bodies: Int32Array.of(0), relation: -1, normal: null, point: null, impulse: null, speed: 0.1,
      }] };
      const full = acceptStaged(AutoMovieKinematicsMotionWriting.write(props));
      const draft = acceptStaged(AutoMovieKinematicsMotionWriting.draft(props));
      for (const motion of [full, draft]) {
        const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion, bodies: Int32Array.of(0) }));
        for (const side of ["left", "right"] as const)
          for (const second of [0.25, 1, 1.25, 1.75]) {
            const actual = reader.read({ second, side, rates: true }).bodies[0]!;
            assert.ok(actual.type === "present");
            const t = second === 1 && side === "left" ? 1 : second % 1;
            assert.equal(actual.values[0], 40 + 4 * t * (1 - t));
            assert.equal(actual.rates?.[0], 4 - 8 * t);
          }
      }
      const expanded = AutoMovieKinematicsMotionPlaying.whole({ motion: compact });
      assert.equal(expanded.bodies[0]!.rig.links.length, 3);
      const sample = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: expanded })).read({ second: 1, side: "right" });
      const body = sample.bodies[0]!;
      assert.ok(body.type === "present");
      assert.equal(body.values.length, 2);
      assert.ok(Math.abs(body.values[0]! - 40) < 1e-9);
      assert.ok(Math.abs(body.values[1]! - 20) < 1e-9);
    }
  });

  test("whole skips prepareWholeRig on already-whole motions, deduplicates shared pruned rigs, and expands an unrelated multi-branch rig", (): void => {
    const yaw = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: -Math.PI / 4, z: 0 });
    const emptyMass = { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } };
    for (const scale of [0.05, 20]) {
      // Unrelated two-branch rig with two independent leader->follower couplings and non-zero rests.
      const multiRig: IAutoMovieRig = {
        type: "rig",
        id: `twin-arm-${scale}`,
        links: [
          { id: "hub", mass: emptyMass, solids: [] },
          { id: "left-a", mass: emptyMass, solids: [] },
          { id: "left-b", mass: emptyMass, solids: [] },
          { id: "right-a", mass: emptyMass, solids: [] },
          { id: "right-b", mass: emptyMass, solids: [] },
        ],
        joints: [
          { id: "jl-a", parent: "hub", child: "left-a", frame: { position: { x: -scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 10 }] } },
          { id: "jl-b", parent: "left-a", child: "left-b", frame: { position: { x: -scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 5 }] } },
          { id: "jr-a", parent: "hub", child: "right-a", frame: { position: { x: scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: -10 }] } },
          { id: "jr-b", parent: "right-a", child: "right-b", frame: { position: { x: scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: -5 }] } },
        ],
        couplings: [
          { type: "table", id: "cl", leader: { of: "jl-a", axis: "turn" }, follower: { of: "jl-b", axis: "turn" }, rows: [{ leader: -90, follower: -45 }, { leader: 90, follower: 45 }] },
          { type: "table", id: "cr", leader: { of: "jr-a", axis: "turn" }, follower: { of: "jr-b", axis: "turn" }, rows: [{ leader: -90, follower: -45 }, { leader: 90, follower: 45 }] },
        ],
      };
      const pruned = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: multiRig, keep: ["jl-a", "jr-a"] }));
      assert.equal(pruned.links.length, 3);
      const declared: IAutoMovieStaging = {
        type: "staging",
        id: `shared-whole-${scale}`,
        tolerance: { distance: 1e-3 * scale, angle: 0.1, time: 1e-3 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: ["a", "b", "c"].map((id, i) => ({
          id, rig: multiRig, start: { in: { type: "world" }, place: { position: { x: i * 4 * scale, y: 0, z: 0 }, rotation: yaw } },
        })),
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 2 } },
        ],
      };
      const staging = acceptStaged(AutoMovieKinematicsStagingReading.read({ staging: declared, rigs: { a: pruned, b: pruned, c: pruned } }));
      const schedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds: Float64Array.of(0, 2, 0, 2), missed: [] }));
      const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1, 2].map((body) => ({
        body,
        interval: { start: 0, end: 2 },
        holder: -1,
        place: constantCurve("place", [body * 4 * scale, 0, 0], 2),
        attitude: constantCurve("attitude", [yaw.x, yaw.y, yaw.z, yaw.w], 2),
        coordinates: [constantCurve("scalar", [20 * (body + 1)], 2), constantCurve("scalar", [-10 * (body + 1)], 2)],
        still: Float64Array.of(20 * (body + 1), -10 * (body + 1)),
      }));
      const compact = acceptStaged(AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces, loose: [], events: [] }));
      const spyRig = (base: typeof pruned, onExpand: () => void): typeof pruned => ({
        ...base,
        whole: base.whole
          ? new Proxy(base.whole, {
              get(target, prop, receiver) {
                if (prop === "rig") onExpand();
                return Reflect.get(target, prop, receiver);
              },
            })
          : undefined,
      });
      let oneBodyExpands: number = 0;
      let threeBodyExpands: number = 0;
      const singleRig = spyRig(pruned, () => { ++oneBodyExpands; });
      const sharedRig = spyRig(pruned, () => { ++threeBodyExpands; });
      const singleCompact = { ...compact, bodies: [{ ...compact.bodies[0]!, rig: singleRig }] };
      const sharedCompact = { ...compact, bodies: compact.bodies.map((b) => ({ ...b, rig: sharedRig })) };

      const expandedOne = AutoMovieKinematicsMotionPlaying.whole({ motion: singleCompact });
      const expanded = AutoMovieKinematicsMotionPlaying.whole({ motion: sharedCompact });
      // Three bodies sharing one pruned rig invoke prepareWholeRig once (identical work to 1 body) and share the expanded rig.
      assert.ok(oneBodyExpands > 0);
      assert.equal(threeBodyExpands, oneBodyExpands);
      assert.equal(expanded.bodies.length, 3);
      assert.equal(expanded.bodies[0]!.rig, expanded.bodies[1]!.rig);
      assert.equal(expanded.bodies[1]!.rig, expanded.bodies[2]!.rig);
      assert.equal(expanded.bodies[0]!.rig.links.length, 5);
      assert.equal(expandedOne.bodies[0]!.rig.links.length, 5);
      // Calling whole() on an already-whole motion returns it unchanged by reference with zero additional expansion.
      const beforeAlreadyWhole: number = threeBodyExpands;
      assert.equal(AutoMovieKinematicsMotionPlaying.whole({ motion: expanded }), expanded);
      assert.equal(threeBodyExpands, beforeAlreadyWhole);
      // Verify playback on expanded multi-branch followers.
      const sample = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: expanded })).read({ second: 1, side: "right" });
      for (let b: number = 0; b < 3; ++b) {
        const got = sample.bodies[b]!;
        assert.ok(got.type === "present");
        assert.equal(got.values.length, 4);
        assert.ok(Math.abs(got.values[2]! - 10 * (b + 1)) < 1e-9);
        assert.ok(Math.abs(got.values[3]! - (-5 * (b + 1))) < 1e-9);
      }
    }
  });
});
