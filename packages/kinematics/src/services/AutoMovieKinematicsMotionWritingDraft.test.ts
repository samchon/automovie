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
      // When no rig lacks a link, whole returns the same motion object.
      assert.equal(AutoMovieKinematicsMotionPlaying.whole({ motion: written }), written);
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
});
