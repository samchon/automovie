import type { IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

/** Each second turns eight degrees from rest to rest, with peak acceleration 48. */
function turns(count: number, sign: number, acceleration: number): IAutoMovieStaging {
  const seconds = Array.from({ length: count + 1 }, (_, i) => i);
  const id = (second: number) => `at-${second}`;
  const rig = createRowRig("bar", ["joint"], { acceleration });
  return {
    ...TRIAL_SETTING, id: "reversals", end: atMoment(id(count)), bodies: [placeBody("bar", rig, {}, true)],
    statements: [
      ...seconds.map((second) => momentAt(id(second), second)),
      {
        type: "base", id: "turns", body: "bar", pace: { type: "keyed" },
        correction: { by: [] },
        during: spanOf(atMoment(id(0)), atMoment(id(count))),
        keys: seconds.map((second) => ({
          at: atMoment(id(second)),
          values: [{ of: "joint", axis: "turn", value: second % 2 === 0 ? 0 : sign * 8, rate: 0 }],
        })),
      },
    ],
  };
}

function session() {
  const events: string[] = [];
  const db = createDatabase({ observe: ({ type, name }) => { events.push(name + "." + type); } });
  const operations = AutoMovieCompilerStagingCompilation.open({
    records: AutoMovieCompilerRecording.create({ registry: db }),
    rig: () => assert.fail("The hinge is inline."),
  });
  return {
    events, close: () => db.close(),
    motion(staging: IAutoMovieStaging) {
      events.length = 0;
      return read(db, (context) => operations.motion(context, { staging, demand: { report: false } }));
    },
    compile(staging: IAutoMovieStaging) {
      events.length = 0;
      return read(db, (context) => operations.compile(context, { staging }));
    },
    work(name: string) {
      return events.filter((event) =>
        event === `stagingCompilation.${name}.execute` || event === `stagingCompilation.${name}.service`).length;
    },
  };
}

test("a base at its acceleration limit plays every reversal without a pose solve or a second clock", () => {
  for (const count of [4, 8]) {
    const live = session();
    try {
      // The second cap admits the same curve only by its declared time tolerance.
      for (const [sign, cap] of [[1, 48], [-1, 47.999]] as const) {
        const staging = turns(count, sign, cap);
        const answer = live.motion(staging);
        assert.ok(answer.success && answer.value);
        const fresh = session();
        try {
          assert.deepEqual(answer, fresh.motion(staging));
          assert.equal(fresh.work("times"), 1);
        } finally {
          fresh.close();
        }
        assert.equal(live.work("base"), 1);
        assert.equal(live.work("check"), 1);
        assert.equal(live.work("pose"), 0);
        assert.equal(live.work("loose"), 0);
        assert.equal(live.work("approach"), 0);
        assert.ok(live.work("times") <= 1);
        const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: answer.value }).value;
        const sample = () => Array.from({ length: count }, (_, i) => {
          const body = reader.read({ second: i + 0.5, side: "right", rates: true }).bodies[0]!;
          assert.equal(body.type, "present");
          return [body.values[0], body.rates![0]];
        });
        const expected = Array.from({ length: count }, (_, i) => [sign * 4, sign * (i % 2 ? -12 : 12)]);
        assert.deepEqual(sample(), expected);
        assert.deepEqual(live.motion(structuredClone(staging)), answer);
        assert.deepEqual(live.events, ["stagingCompilation.played.reuse"]);
        assert.deepEqual(sample(), expected);
      }
    } finally {
      live.close();
    }
  }
});

test("a base at its acceleration limit loses and regains admission when only the cap changes", () => {
  const live = session();
  try {
    // The previous version is retained beside the current one. A true
    // undo reuses it, whereas a new cap must perform its own check.
    for (const [cap, undo] of [[47.999, false], [47.8, false], [47.999, true], [48, false]] as const) {
      const staging = turns(4, -1, cap);
      const result = live.compile(staging);
      const fresh = session();
      try {
        assert.deepEqual(result, fresh.compile(staging));
        assert.equal(fresh.work("check"), 1);
      } finally {
        fresh.close();
      }
      assert.ok(result.value);
      const { motion, report } = result.value;
      const misses = report.limits.filter(({ limit, answer }) =>
        limit.field === "acceleration" && answer.outcome.type !== "met");
      assert.equal(misses.length > 0, cap === 47.8);
      for (const { limit, answer } of misses) {
        assert.equal(limit.limit.value, cap);
        assert.equal(answer.outcome.type, "nearest");
        assert.equal(Math.abs(answer.outcome.remains.value), 48 - cap);
      }
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value;
      for (const side of ["left", "right"] as const) {
        const one = reader.read({ second: 1, side, rates: true }).bodies[0]!;
        assert.equal(one.type, "present");
        assert.equal(one.values[0], -8);
        assert.equal(Math.abs(one.rates![0]!), 0);
      }
      assert.equal(live.work("pose"), 0);
      assert.equal(live.work("loose"), 0);
      assert.equal(live.work("check"), undo ? 0 : 1);
      // An exact undo returns the complete checked result before playback.
      if (undo) assert.deepEqual(live.events, ["stagingCompilation.compilation.reuse"]);
      else {
        for (const name of ["compilation", "played"]) {
          const prefix = `stagingCompilation.${name}.`;
          assert.deepEqual(live.events.filter((event) => event.startsWith(prefix)), [prefix + "execute"]);
        }
      }
      assert.deepEqual(live.compile(structuredClone(staging)), result);
      assert.deepEqual(live.events, ["stagingCompilation.compilation.reuse"]);
      // The motion-only consumer reaches the inner record directly,
      // including when the preceding compilation restored a prior cap.
      assert.deepEqual(live.motion(structuredClone(staging)).value, motion);
      assert.deepEqual(live.events, ["stagingCompilation.played.reuse"]);
    }
  } finally {
    live.close();
  }
});
