import type { IAutoMovieStagedMotion, IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./AutoMovieCompiler";
import { createBarrierStaging } from "./internal/test/createBarrierStaging";
import { atMoment } from "./internal/test/trial/atMoment";
import { momentAt } from "./internal/test/trial/momentAt";

const { id, rig, start } = createBarrierStaging().bodies[0]!;

function fall(end: number): IAutoMovieStaging {
  return {
    type: "staging", id: "fall", end: atMoment("stop"),
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -8, z: 0 }, clearance: null,
    bodies: [{ id, rig, start }],
    statements: [momentAt("stop", end)],
  };
}

const next: IAutoMovieStaging = { ...fall(1), id: "next", bodies: [{ id, rig }] };

function continuation(session: AutoMovieCompiler, motion: IAutoMovieStagedMotion, second: number) {
  const request = { staging: next.id, continues: { motion, second } };
  const result = session.trace(() => session.staging.compile(request));
  assert.ok(result.dependency.complete && result.dependency.digest);
  const answer = result.value;
  assert.ok(answer.value);
  const cut = Math.max(0, Math.min(second, motion.interval.end));
  assert.equal(answer.value.motion.history?.motion, motion);
  assert.equal(answer.value.motion.history?.second, cut);
  assert.deepEqual(answer.success ? [] : answer.errors.map(({ kind, segments, value }) =>
    [kind, segments, value]), cut === second ? [] : [["range", ["continues", "second"], second]]);
  return result;
}

test.each([4, 8])("continuation cuts keep %i distinct range errors while sharing both endpoint states", (count) => {
  const open = (calls: string[], capacity?: number) => new AutoMovieCompiler({
    capacity,
    observe({ type, name }) {
      if (type === "execute") calls.push(name);
    },
  });
  const live: string[] = [], cold: string[] = [];
  using session = open(live);
  using evicted = open(cold, 0);
  assert.ok(session.replace([fall(1), next]).success);
  assert.ok(evicted.add(structuredClone(next)).success);
  const source = session.staging.motion({ staging: "fall" });
  assert.ok(source.success);
  live.length = 0;
  const times = Array.from({ length: count }, (_, i) => i % 2 ? -i : 2 + i);
  times.push(1, 0);
  const rows = times.map((second) => {
    const current = continuation(session, source.value, second);
    assert.deepEqual(current, continuation(evicted, source.value, second));
    return current;
  });
  assert.equal(new Set(rows.map((row) => row.dependency.digest)).size, times.length);
  const plays = (calls: string[]) => calls.filter((name) => name === "stagingCompilation.played").length;
  assert.ok(plays(cold) > 2);
  assert.ok(plays(live) <= 2);
  live.length = 0;
  for (let i = times.length - 1; i >= 0; --i)
    assert.deepEqual(continuation(session, structuredClone(source.value), times[i]!), rows[i]);
  assert.deepEqual(live, []);
});

test("continuation cuts restore the right finding and velocity after an end edit, undo and redo", () => {
  const retained: (() => void)[] = [];
  const calls: string[] = [];
  {
    using session = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute" || type === "service") calls.push(name);
      },
    });
    assert.ok(session.add(next).success);
    const history: ReturnType<typeof continuation>[] = [];
    for (const end of [0.5, 1, 0.5, 1]) {
      const stage = fall(end);
      assert.ok(session.replace([stage, next]).success);
      const source = session.staging.motion({ staging: stage.id });
      assert.ok(source.success);
      const current = continuation(session, source.value, 0.75);
      using fresh = new AutoMovieCompiler();
      assert.ok(fresh.replace(structuredClone([stage, next])).success);
      const from = fresh.staging.motion({ staging: stage.id });
      assert.ok(from.success);
      const expected = continuation(fresh, from.value, 0.75);
      assert.deepEqual(current, expected);
      if (history.length >= 2) assert.deepEqual(current, history.at(-2));
      history.push(current);
      const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: current.value.value!.motion });
      const control = AutoMovieKinematicsMotionPlaying.prepare({ motion: expected.value.value!.motion });
      assert.ok(player.success && control.success);
      calls.length = 0;
      const times = [1, 0, 1 / 24, 1 / 60, 0.5, 0];
      const requests = times.flatMap((second) => (["left", "right"] as const)
        .map((side) => ({ second, side, rates: true })));
      const samples = requests.map((at) => structuredClone(control.value.read(at)));
      // The ball starts at 1 m with 6 m/s upward. A late join continues from the last state.
      const elapsed = Math.min(0.75, end);
      const body = samples[3]!.bodies[0]!;
      assert.ok(body.type === "present" && body.velocities);
      assert.ok(Math.abs(body.frames[1]! - (1 + 6 * elapsed - 4 * elapsed * elapsed)) < 0.001);
      assert.ok(Math.abs(body.velocities[1]! - (6 - 8 * elapsed)) < 0.001);
      retained.push(() => assert.deepEqual(player.value.batch(requests), samples));
      for (const replay of retained) replay();
      assert.deepEqual(calls, []);
    }
    assert.notDeepEqual(history[0]!.dependency, history[1]!.dependency);
  }
  for (const replay of retained) replay();
  assert.deepEqual(calls, []);
});
