import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CLOTHED_RIG } from "../internal/test/CLOTHED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { bindPasses } from "../internal/test/bindPasses";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsLooseStopping } from "./AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsMovementWriting } from "./AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsTimeSetting } from "./AutoMovieKinematicsTimeSetting";

describe("AutoMovieKinematicsLooseStopping", (): void => {
  test("stiffen, moverOf, and stop handle loose parts, whole-body simulation, and empty/non-crossing courses across scales", (): void => {
    for (const end of [0.5, 4]) {
      const declared: IAutoMovieStaging = {
        type: "staging",
        id: `loose-${end}`,
        tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: [{
          id: "banner",
          rig: CLOTHED_RIG,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        }],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: end } },
        ],
      };
      const staging = acceptStaged(readStaged(declared));
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const passes = bindPasses();
      const timed = acceptStaged(AutoMovieKinematicsTimeSetting.set({
        passes,
        staging,
        reads,
        ways: [],
        state: { durations: [], limits: new Map(), wanted: [] },
      }));
      const schedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds: timed.schedule.seconds, missed: [] }));

      // stiffen keeps both loose parts (cloth sheet + rope cord) in rest shape across [0, end].
      const stiff = AutoMovieKinematicsLooseStopping.stiffen(staging, schedule);
      assert.equal(stiff.length, 1);
      assert.equal(stiff[0]!.body, 0);
      assert.equal(stiff[0]!.parts.length, 2);
      assert.deepEqual(stiff[0]!.parts[0]!.interval, { start: 0, end });
      assert.equal(stiff[0]!.parts[0]!.points, CLOTHED_RIG.loose![0]!.type === "sheet" ? CLOTHED_RIG.loose![0]!.rest.length / 3 : 0);

      // moverOf selects simulation for a whole body (loose === null) without scanning staging.statements.
      let stmtReads = 0;
      const watchedStaging = { ...staging, get statements() { ++stmtReads; return staging.statements; } };
      assert.equal(AutoMovieKinematicsLooseStopping.moverOf({ staging: watchedStaging, schedule }, { body: 0, link: 0, loose: null }), "simulation");
      assert.equal(AutoMovieKinematicsLooseStopping.moverOf({ staging: watchedStaging, schedule }, { body: 0, link: null, loose: null }), "simulation");
      assert.equal(stmtReads, 0);
      const clothMover = AutoMovieKinematicsLooseStopping.moverOf({ staging, schedule }, { body: 0, link: null, loose: 0 });
      const cordMover = AutoMovieKinematicsLooseStopping.moverOf({ staging, schedule }, { body: 0, link: null, loose: 1 });
      assert.equal(clothMover, "lag");
      assert.equal(cordMover, "lag");
      const held = acceptStaged(readStaged({
        ...declared,
        statements: [...declared.statements, {
          type: "relation", id: "hold", meet: "frames",
          a: { type: "world" }, b: { type: "body", body: "banner", frame: "spot" },
          during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
        }],
      }));
      const heldSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging: held, seconds: schedule.seconds, missed: [] }));
      for (const loose of [0, 1])
        assert.equal(AutoMovieKinematicsLooseStopping.moverOf(
          { staging: held, schedule: heldSchedule }, { body: 0, link: null, loose },
        ), loose === 0 ? "simulation" : "lag");
      // Edit and restore parity back to unheld staging.
      assert.equal(AutoMovieKinematicsLooseStopping.moverOf({ staging, schedule }, { body: 0, link: null, loose: 0 }), clothMover);
      for (const part of stiff[0]!.parts) {
        const matter = CLOTHED_RIG.loose![part.part]!;
        assert.ok(matter.type !== "joints");
        assert.deepEqual(part.places, Float32Array.from(matter.rest));
        assert.deepEqual(part.speeds, new Float32Array(matter.rest.length));
      }

      // stop reuses already-ended runs by identity without touching requests when no run crosses second.
      const pieces = AutoMovieKinematicsMovementWriting.stand(passes, staging, timed.schedule.seconds);
      const run = {
        interval: { start: 0, end }, pieces, loose: [], loads: [], events: [],
        end: [], fits: "", parted: [], kept: [],
      };
      const course = {
        bodies: Int32Array.of(0), leaders: new Int32Array(), members: "banner",
        before: null, runs: [run], stopped: [],
      };
      let requestReads = 0;
      const watchedRequests = new Proxy([] as readonly never[], {
        get(target, prop, receiver) {
          if (prop === Symbol.iterator) ++requestReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      for (const second of [0, end / 2, end]) {
        const [result] = AutoMovieKinematicsLooseStopping.stop(timed, { pieces }, [course], second === end ? watchedRequests : [], second, null);
        assert.deepEqual(result!.stopped, second === end ? [run] : []);
        if (second === end) assert.equal(result!.stopped[0], run);
        assert.deepEqual(course.stopped, []);
      }
      assert.equal(requestReads, 0);
      assert.deepEqual(
        AutoMovieKinematicsLooseStopping.stop(timed, { pieces }, [], [], end / 2, null),
        [],
      );
    }
  });
});
