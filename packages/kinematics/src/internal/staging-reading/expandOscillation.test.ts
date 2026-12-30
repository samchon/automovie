import type { IAutoMovieStagingKeys } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsStatementResolving } from "../../services/AutoMovieKinematicsStatementResolving";
import { compileStagingMotion } from "../staging-playing/compileStagingMotion";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { readStaged } from "../test/readStaged";
import { stageSixLegged } from "../test/stageSixLegged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";

test.each([
  ["bearing", 40, 2.9, 4, 0.9, false],
  ["beam", 14, 2.4, 3, 1, false],
  ["hanger", -25, 2, 4, 0.7, true],
] as const)("%s stops only at the declared extrema", (of, value, period, cycles, retention, settle) => {
  const wish: IAutoMovieStagingKeys = {
    type: "keys", id: "arc", body: "row", pace: { type: "eased" },
    keys: [{ at: atMoment("start"), values: [{ of, axis: "turn", value }] }],
    oscillation: { period, cycles, retention, settle },
  };
  const rig = createRowRig("row", retention === 1 ? ["pivot", of] : [of]);
  const played = acceptStaged(compileStagingMotion({
    passes: bindPasses(), continues: null, rig: () => assert.fail("inline rig"),
    staging: {
      ...TRIAL_SETTING, id: "turns", end: { type: "edge", statement: wish.id, side: "end" },
      bodies: [placeBody(wish.body, rig, { place: TRIAL_ORIGIN }, true)],
      statements: [momentAt("start", 0), wish],
    },
  }));
  assert.deepEqual(played.findings, []);
  const sampleAt = (second: number) => {
    const state = acceptStaged(AutoMovieKinematicsMotionPlaying.state({ motion: played.motion, second, side: "right" }));
    const sample = state.bodies[0]!.sample;
    assert.equal(sample.type, "present");
    return sample;
  };
  for (let i = 0; i <= 2 * cycles; ++i) {
    const second: number = period * i / 2;
    const sample = sampleAt(second);
    const angle: number = sample.values.at(-1)!;
    const sign: number = (i % 2 === 0 ? 1 : -1) * Math.sign(value);
    if (settle && i === 2 * cycles) assert.ok(Math.abs(angle) <= 0.01);
    else {
      assert.equal(Math.sign(angle), sign);
      const expected: number = i === 0 ? value : i === 1
        ? -value * Math.sqrt(retention)
        : sampleAt(period * (i - 2) / 2).values.at(-1)! * retention;
      assert.ok(Math.abs(angle - expected) <= 0.01);
    }
    assert.ok(Math.abs(sample.rates!.at(-1)!) <= 0.001);
    if (i < 2 * cycles)
      for (const fraction of [1, 2, 3])
        assert.ok(sign * sampleAt(second + period * fraction / 8).rates!.at(-1)! < 0);
  }
  assert.equal(wish.keys.length, 1);
});

test("invalid oscillation fields leave the initial key and the other statements", () => {
  const result = readStaged(stageSixLegged([momentAt("start", 0), {
    type: "keys", id: "turn", body: "walker", pace: { type: "eased" },
    keys: [{ at: atMoment("start"), values: [{ of: "upper-0", axis: "turn", value: 12 }] }],
    oscillation: { period: 0, cycles: 0.5, retention: 2 },
  }, momentAt("after", 1)]));
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments.join(".")]), [
    ["range", "statements.1.oscillation.period"],
    ["range", "statements.1.oscillation.cycles"],
    ["range", "statements.1.oscillation.retention"],
  ]);
  assert.deepEqual(result.value?.statements.map(({ statement }) => statement.id), ["start", "turn", "after"]);
});

test("an offset and both coordinates share one clock in a prepared reading", () => {
  const wish: IAutoMovieStagingKeys = {
    type: "keys", id: "shift", body: "walker", pace: { type: "eased" },
    keys: [{ at: atMoment("start", 0.5), values: [{ of: "upper-0", value: 16 }, { of: "upper-1", value: -8 }] }],
    oscillation: { period: 2, cycles: 1, retention: 0.25 },
  };
  const stage = acceptStaged(readStaged(stageSixLegged([momentAt("start", 0), wish])));
  const resolve = AutoMovieKinematicsStatementResolving.prepare(stage);
  const original = stage.statements[1]!;
  const repeated = acceptStaged(resolve(wish));
  assert.deepEqual(repeated.moments, original.moments);
  assert.ok(repeated.statement.type === "keys");
  assert.deepEqual(repeated.statement.keys.map(({ at, values }) =>
    [at, values.map(({ value, rate }) => [value, rate])]), [
    [atMoment("start", 0.5), [[16, 0], [-8, 0]]],
    [atMoment("start", 1.5), [[-8, 0], [4, 0]]],
    [atMoment("start", 2.5), [[4, 0], [-2, 0]]],
  ]);
  assert.equal(resolve({ ...wish, oscillation: { period: 3, cycles: 1, retention: 1 } }).success, false);
  assert.deepEqual(acceptStaged(resolve(wish)), repeated);
});
