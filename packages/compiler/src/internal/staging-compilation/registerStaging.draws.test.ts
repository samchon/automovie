import type {
  IAutoMovieNumberDrawn,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

function drawnCycle(body: string, value: IAutoMovieNumberDrawn): IAutoMovieStaging {
  const from = { type: "edge", statement: "pulse", side: "begin" } as const;
  const to = { type: "edge", statement: "pulse", side: "end" } as const;
  return {
    ...TRIAL_SETTING, id: "repeating", end: atMoment("finish"),
    bodies: [placeBody(body, createRowRig("shaft", ["joint"]), {}, true)],
    statements: [
      momentAt("zero", 0), momentAt("finish", 4),
      {
        type: "cycle", id: "pulse", from: atMoment("zero"),
        until: { type: "passes", count: 2 }, period: { least: 2, most: 2 },
        members: [{ phase: 0, statements: [
          baseOf("lift", body, spanOf(from, to), [
            { at: from, values: [{ of: "joint", axis: "turn", value: 0, rate: 0 }] },
            { at: { type: "between", from, to, share: 0.5 }, values: [{ of: "joint", axis: "turn", value, rate: 0 }] },
            { at: to, values: [{ of: "joint", axis: "turn", value: 0, rate: 0 }] },
          ]),
        ] }],
      },
    ],
  };
}

function readChannel(motion: IAutoMovieStagedMotion, index: number) {
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  return (second: number) => {
    const body = player.value.read({ second, rates: true }).bodies[index]!;
    assert.equal(body.type, "present");
    return { angle: body.values[0]!, rate: body.rates![0]! };
  };
}

test.each(["body", "occurrence"] as const)("an authored draw per %s survives edits, reversed seeks and eviction", (per) => {
  const kept: (() => void)[] = [];
  const initial = "rocker";
  for (const capacity of [0, 2 ** 23]) {
    using session = new AutoMovieCompiler({ brands: types, capacity });
    const play = (name: string, seed?: number, key?: string) => {
      const declaration = drawnCycle(name, {
        type: "drawn", law: "even", mean: 20, deviation: 4, per,
        ...(seed === undefined ? {} : { seed }), ...(key === undefined ? {} : { key }),
      });
      const request = { staging: declaration.id };
      assert.ok(session.replace([declaration]).success);
      const result = session.staging.motion(request);
      using fresh = new AutoMovieCompiler({ brands: types, capacity: 0 });
      assert.ok(fresh.replace([structuredClone(declaration)]).success);
      assert.deepEqual(result, fresh.staging.motion(request));
      assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
      assert.deepEqual(session.staging.motion(request), result);
      const read = readChannel(result.value, 0);
      const peaks = [read(1).angle, read(3).angle];
      for (const [pass, peak] of peaks.entries()) {
        assert.ok(peak >= 16 && peak <= 24);
        const half = read(pass * 2 + 0.5);
        assert.ok(Math.abs(half.angle - peak / 2) < 1e-9);
        assert.ok(Math.abs(half.rate - peak * 1.5) < 1e-9);
      }
      if (seed !== undefined) assert.equal(peaks[0] === peaks[1], per === "body");
      const samples = [0, 0.5, 1, 2, 3, 3.5].map(read);
      kept.push(() => assert.deepEqual([3.5, 3, 2, 1, 0.5, 0].map(read), samples.slice().reverse()));
      return peaks;
    };
    assert.deepEqual(play(initial), [20, 20]);
    const first = play(initial, 17);
    const renamed = play("j-938", 17);
    if (per === "body") assert.notDeepEqual(renamed, first);
    else assert.deepEqual(renamed, first);
    const keyed = play(initial, 17, "one");
    assert.notDeepEqual(play(initial, 17, "two"), keyed);
    assert.notDeepEqual(play(initial, 41, "one"), keyed);
    assert.deepEqual(play(initial, 17, "one"), keyed);
    assert.deepEqual(play(initial, 17), first);
  }
  for (const replay of kept) replay();
});

test.each(["both", "follower"])("a change to the shared clock moves the second actor with unchanged keys, reading %s", (scope) => {
  const calls: string[] = [];
  const unexpected: object[] = [];
  using session = new AutoMovieCompiler({
    brands: types,
    observe({ name, type }) {
      if (type === "execute" || type === "service") calls.push(name);
    },
  });
  const names = ["drive-a", "follower-19"];
  const rig = createRowRig("clocked", ["hub"]);
  const turns = names.map((body, i) =>
    baseOf("turn-" + body, body, spanOf(atMoment("begin"), atMoment("end")),
      ["begin", "peak", "end"].map((id, j) => ({
        at: atMoment(id), values: [{ of: "hub", axis: "turn", value: j === 1 ? 12 * (i + 1) : 0, rate: 0 }],
      })),
    ));
  const play = (seed: number, undo = false) => {
    const delay: IAutoMovieNumberDrawn = {
      type: "drawn", per: "occurrence", law: "even", mean: 1, deviation: 0.2, seed, key: "cue",
    };
    const trial: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "two-clocks", end: atMoment("end"),
      bodies: names.map((body) => placeBody(body, { ...rig, id: "rig-" + body }, {}, true)),
      statements: [
        momentAt("begin", 0), momentAt("end", 2),
        { type: "instant", id: "peak", bounds: [{ after: atMoment("begin"), least: delay, most: { ...delay } }] },
        ...turns,
      ],
    };
    const request = {
      staging: trial.id,
      ...(scope === "follower" && {
        demand: { outputs: [{ body: names[1]!, channels: ["hub"], links: [] }] },
      }),
    };
    calls.length = 0;
    const admitted = session.replace([trial]);
    assert.ok(admitted.success, JSON.stringify(admitted.success || admitted.errors));
    const result = session.staging.motion(request);
    using fresh = new AutoMovieCompiler({ capacity: 0, brands: types });
    assert.ok(fresh.replace([structuredClone(trial)]).success);
    assert.deepEqual(result, fresh.staging.motion(request));
    assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
    const motion = result.value;
    const when = motion.curves[motion.bodies[1]!.coordinates[0]!]!.times[1]!;
    assert.ok(when >= 0.8 && when <= 1.2);
    if (scope === "follower") assert.equal(motion.bodies[0]!.coordinates[0], -1);
    else {
      assert.equal(motion.curves[motion.bodies[0]!.coordinates[0]!]!.times[1], when);
      assert.ok(Math.abs(readChannel(motion, 0)(when).angle - 12) < 1e-9);
    }
    const read = readChannel(motion, 1);
    assert.ok(Math.abs(read(when).angle - 24) < 1e-9);
    const mid = read(when / 2);
    assert.ok(Math.abs(mid.angle - 12) < 1e-9);
    assert.ok(Math.abs(mid.rate - 36 / when) < 1e-9);
    for (const name of ["base", "check", "motion", "times"]) {
      const count = calls.filter((call) => call === "stagingCompilation." + name).length;
      if (undo ? count > 1 : count !== 1) unexpected.push({ seed, undo, name, count });
    }
    assert.ok(!calls.includes("stagingCompilation.pose"));
    calls.length = 0;
    assert.deepEqual(session.staging.motion(request), result);
    assert.deepEqual(calls, []);
    return { when, before: read(0.5), result };
  };
  const before = play(17);
  const changed = play(41);
  assert.notEqual(changed.when, before.when);
  assert.notEqual(changed.before.angle, before.before.angle);
  assert.notEqual(changed.before.rate, before.before.rate);
  assert.deepEqual(play(17, true), before);
  assert.deepEqual(unexpected, []);
});
