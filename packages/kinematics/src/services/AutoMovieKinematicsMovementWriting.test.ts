import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { bindPasses } from "../internal/test/bindPasses";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMovementWriting } from "./AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsTimeSetting } from "./AutoMovieKinematicsTimeSetting";

describe("AutoMovieKinematicsMovementWriting", (): void => {
  test("stand, write (named and draft), and measureStruts work across unrelated rigs, scales, and orientations", (): void => {
    const passes = bindPasses();
    for (const base of [PERSON_LIFTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const declared: IAutoMovieStaging = {
        ...base,
        end: { type: "instant", id: "last" },
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "last", at: { type: "second", second: 2 } },
        ],
      };
      const staging = acceptStaged(readStaged(declared));
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const timed = acceptStaged(AutoMovieKinematicsTimeSetting.set({
        passes,
        staging,
        reads,
        ways: [],
        state: { durations: [], limits: new Map(), wanted: [] },
      }));
      const pieces = AutoMovieKinematicsMovementWriting.stand(passes, staging, timed.schedule.seconds);
      assert.equal(pieces.length, staging.bodies.length);

      const finalMotion = acceptStaged(AutoMovieKinematicsMovementWriting.write(timed, { pieces }, { name: "final", loose: [] }));
      const draftMotion = acceptStaged(AutoMovieKinematicsMovementWriting.write(timed, { pieces }, { name: null, loose: [] }));
      assert.equal(finalMotion.bodies.length, staging.bodies.length);
      assert.equal(draftMotion.bodies.length, staging.bodies.length);
      assert.equal(finalMotion.interval.end, 2);

      // measureStruts reports no findings when no tie is overstretched.
      const findings = AutoMovieKinematicsMovementWriting.measureStruts(timed, { pieces, masses: [], runs: [] });
      assert.deepEqual(findings, []);
    }

    // Scaled & rotated custom rig with a taut tie influence to exercise stand + write + measureStruts directly.
    const yaw = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: Math.PI / 5, z: 0 });
    for (const scale of [0.1, 10]) {
      const rig: IAutoMovieRig = {
        type: "rig",
        id: `post-${scale}`,
        links: [{ id: "root", mass: null, solids: [] }],
      };
      const declared: IAutoMovieStaging = {
        type: "staging",
        id: `strut-${scale}`,
        tolerance: { distance: 1e-3 * scale, angle: 0.1, time: 1e-3 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: [
          { id: "a", rig, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: yaw } } },
          { id: "b", rig, start: { in: { type: "world" }, place: { position: { x: 3 * scale, y: 0, z: 0 }, rotation: yaw } } },
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 1 } },
          {
            type: "influence",
            id: "cord",
            when: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
            law: {
              type: "tie",
              a: { type: "body", body: "a" },
              b: { type: "body", body: "b" },
              length: 2 * scale,
              stretch: null,
            },
          },
        ],
      };
      const staging = acceptStaged(readStaged(declared));
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const timed = acceptStaged(AutoMovieKinematicsTimeSetting.set({
        passes,
        staging,
        reads,
        ways: [],
        state: { durations: [], limits: new Map(), wanted: [] },
      }));
      const pieces = AutoMovieKinematicsMovementWriting.stand(passes, staging, timed.schedule.seconds);
      const motion = acceptStaged(AutoMovieKinematicsMovementWriting.write(timed, { pieces }, { name: "tied", loose: [] }));
      const sample = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion })).read({ second: 0.5, side: "right" });
      assert.ok(sample.bodies[1]!.type === "present");
      assert.ok(Math.abs(sample.bodies[1]!.frames[0]! - 3 * scale) < 1e-9 * scale);
      // Tie length is 2*scale while bodies stand 3*scale apart -> measureStruts flags the overstretch!
      const stretchFindings = AutoMovieKinematicsMovementWriting.measureStruts(timed, { pieces, masses: [], runs: [] });
      assert.ok(stretchFindings.length >= 1);
      assert.equal(stretchFindings.length, 1);
      const missed = stretchFindings[0]!;
      assert.equal(missed.kind, "missed");
      assert.equal(missed.severity, "warning");
      assert.deepEqual(missed.segments, ["statements", 2, "law", "length"]);
      assert.ok(typeof missed.value === "number" && Math.abs(missed.value - scale) < 1e-12 * scale);
      assert.match(missed.reason, /at 0 s/);

      // Edit and restore parity for stand, write (named and draft), and measureStruts.
      const piecesAgain = AutoMovieKinematicsMovementWriting.stand(passes, staging, timed.schedule.seconds);
      assert.deepEqual(piecesAgain, pieces);
      assert.ok(pieces[0]!.coordinates.every((c) => c === null));
      const shortened = acceptStaged(AutoMovieKinematicsMovementWriting.write(timed, { pieces }, { name: null, loose: [], end: 0.5 }));
      assert.equal(shortened.interval.end, 0.5);
      const impacted = acceptStaged(AutoMovieKinematicsMovementWriting.write(
        timed,
        { pieces },
        {
          name: null,
          loose: [{
            loose: [],
            opened: [],
            events: [{
              kind: "impact",
              second: 0.5,
              statement: -1,
              a: { body: 0, link: 0, loose: null },
              b: { body: 1, link: 0, loose: null },
              point: { x: 0, y: 0, z: 0 },
              impulse: { x: 0, y: 1, z: 0 },
              normal: { x: 0, y: 1, z: 0 },
              speed: 0.1,
            }],
          }],
        },
      ));
      assert.equal(impacted.events.filter((e) => e.kind === "impact").length, 1);
      assert.deepEqual(
        AutoMovieKinematicsMovementWriting.write(timed, { pieces }, { name: "tied", loose: [] }),
        AutoMovieKinematicsMovementWriting.write(timed, { pieces }, { name: "tied", loose: [] }),
      );
    }

    // stand skips bodies whose existence interval has zero length (from === to).
    const zeroBodyRig: IAutoMovieRig = { type: "rig", id: "dot", links: [{ id: "root", mass: null, solids: [] }] };
    const zeroDeclared: IAutoMovieStaging = {
      type: "staging",
      id: "zero-life",
      tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [
        { id: "alive", rig: zeroBodyRig, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
        { id: "instant-body", rig: zeroBodyRig, exists: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "zero" } }, start: { in: { type: "world" }, place: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "zero", at: { type: "second", second: 0 } },
        { type: "instant", id: "end", at: { type: "second", second: 1 } },
      ],
    };
    const baseZeroStaging = acceptStaged(readStaged(zeroDeclared));
    // Muted body after TimeSetting.settle has from === to (-1 === -1) and is skipped by stand.
    const zeroStaging = {
      ...baseZeroStaging,
      bodies: baseZeroStaging.bodies.map((b, i) => (i === 1 ? { ...b, from: -1, to: -1 } : b)),
    };
    const zeroSeconds = Float64Array.from(zeroStaging.moments, (m, i) => (i === 0 ? 0 : m.second ?? 1));
    const zeroPieces = AutoMovieKinematicsMovementWriting.stand(passes, zeroStaging, zeroSeconds);
    assert.deepEqual(zeroPieces.map(({ body }) => body), [0]);

    // measureStruts restricts bend scanning to bodies referenced by each tie (zero reads on unrelated bodies),
    // supports intermediate pulleys (`over`), and matches fresh calls across edit and restore.
    const pulleyDeclared: IAutoMovieStaging = {
      type: "staging",
      id: "pulley-strut",
      tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [
        { id: "a", rig: zeroBodyRig, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
        { id: "b", rig: zeroBodyRig, start: { in: { type: "world" }, place: { position: { x: 2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
        { id: "pulley", rig: zeroBodyRig, start: { in: { type: "world" }, place: { position: { x: 1, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
        { id: "bystander", rig: zeroBodyRig, start: { in: { type: "world" }, place: { position: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "end", at: { type: "second", second: 1 } },
        {
          type: "influence",
          id: "pulley-cord",
          when: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
          law: {
            type: "tie",
            a: { type: "body", body: "a" },
            b: { type: "body", body: "b" },
            over: [{ type: "body", body: "pulley" }],
            length: 2,
            stretch: null,
          },
        },
      ],
    };
    const pulleyStaging = acceptStaged(readStaged(pulleyDeclared));
    const pulleyReads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging: pulleyStaging }));
    const pulleyTimed = acceptStaged(AutoMovieKinematicsTimeSetting.set({
      passes,
      staging: pulleyStaging,
      reads: pulleyReads,
      ways: [],
      state: { durations: [], limits: new Map(), wanted: [] },
    }));
    const pulleyPieces = AutoMovieKinematicsMovementWriting.stand(passes, pulleyStaging, pulleyTimed.schedule.seconds);
    let bystanderPlaceReads = 0;
    const watchedPulleyPieces = pulleyPieces.map((piece) => (piece.body !== 3 ? piece : {
      ...piece,
      get place() {
        ++bystanderPlaceReads;
        return piece.place;
      },
    }));
    const pulleyFindings = AutoMovieKinematicsMovementWriting.measureStruts(
      pulleyTimed,
      { pieces: watchedPulleyPieces, masses: [], runs: [] },
    );
    assert.equal(bystanderPlaceReads, 0);
    assert.equal(pulleyFindings.length, 1);
    assert.ok(Math.abs(Number(pulleyFindings[0]!.value) - (2 * Math.SQRT2 - 2)) < 1e-12);
    assert.deepEqual(
      AutoMovieKinematicsMovementWriting.measureStruts(pulleyTimed, { pieces: pulleyPieces, masses: [], runs: [] }),
      pulleyFindings,
    );
  });
});
