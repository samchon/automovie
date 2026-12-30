import type { IAutoMovieRig, IAutoMovieStagingKeys } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { settleJoint } from "../pose-solve/settleJoint";
import { solvePose } from "../pose-solve/solvePose";
import { compileStagingMotion } from "../staging-playing/compileStagingMotion";
import { reportPlayed } from "../staging-playing/reportPlayed";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { bindPasses } from "../test/bindPasses";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

test.each([4, 8])("an independent keyed wish joins %i spans with no searches or extra lays", (count) => {
  const body = "segment";
  const joint = { of: "bearing", axis: "turn" };
  const keys = Array.from({ length: count + 1 }, (_, i) => ({
    at: atMoment(`t${i}`), values: [{ ...joint, value: (i % 2) * 18, rate: 0 }],
  }));
  const end = keys[count]!.at;
  const work: number[][] = [];
  let base;
  for (const kind of ["base", "points", "wish"] as const) {
    const passes = bindPasses();
    let searches = 0;
    let lays = 0;
    const played = compileStagingMotion({
      passes: {
        ...passes,
        solvePose: (unit, props) => {
          if (props.rounds > 0) ++searches;
          return passes.solvePose(unit, props);
        },
        layBase: (unit, props) => {
          ++lays;
          return passes.layBase(unit, props);
        },
      },
      continues: null,
      rig: () => assert.fail("inline rig"),
      staging: {
        ...TRIAL_SETTING, id: "rotor", end,
        bodies: [placeBody(body, createRowRig(body, [joint.of]), { place: TRIAL_ORIGIN }, true)],
        statements: [
          ...keys.map((_, i) => momentAt(`t${i}`, i)),
          ...(kind === "points" ? keys.map(({ at, values }, i) => goalOnValue({
            ...joint, body, id: `goal${i}`, at, value: values[0]!.value, spread: 0,
          })) : kind === "base" ? [baseOf("turn", body, spanOf(keys[0]!.at, end), keys)] :
            [{ type: "keys" as const, id: "turn", body, keys, pace: { type: "keyed" as const } }]),
        ],
      },
    });
    if (!played.success) assert.fail(JSON.stringify(played.errors));
    const { report, findings } = reportPlayed(passes, played.value);
    assert.deepEqual(findings, []);
    assert.deepEqual(played.value.findings, []);
    if (kind === "base") base = { motion: played.value.motion, report };
    if (kind === "wish") {
      assert.ok(base);
      assert.deepEqual(played.value.motion, base.motion);
      assert.deepEqual(report.corrections, base.report.corrections);
      assert.notDeepEqual(report.statements, base.report.statements);
    }
    const times = [count - 0.5, 0, 1.5, ...Array.from({ length: count * 4 + 1 }, (_, i) => count - i / 4), 0.5, 1.5];
    let difference = 0;
    for (const second of times) for (const side of ["left", "right"] as const) {
      const state = AutoMovieKinematicsMotionPlaying.state({ motion: played.value.motion, second, side });
      assert.ok(state.success);
      const sample = state.value.bodies[0]!.sample;
      assert.equal(sample.type, "present");
      const start = Math.floor(second);
      const t = second - start;
      const from = (start % 2) * 18;
      const delta = 18 - 2 * from;
      const expected = from + delta * t * t * (3 - 2 * t);
      difference = Math.max(difference, Math.abs(sample.values[0]! - expected));
      if (kind !== "points") assert.ok(Math.abs(sample.rates![0]! - delta * 6 * t * (1 - t)) < 1e-10);
    }
    assert.ok(kind === "points" ? difference > 2 : difference === 0, JSON.stringify({ kind, difference }));
    work.push([searches, lays]);
  }
  assert.deepEqual(work, [[0, 1], [0, 1], [0, 1]]);
});

test("a keyed joint keeps the full answer and reopens for a limit, coupling or competing rank", () => {
  const at = atMoment("start");
  const axis = { of: "bearing", axis: "turn" };
  const wish = (value: number): IAutoMovieStagingKeys => ({
    type: "keys", id: "keys", body: "rotor", rank: 10, pace: { type: "keyed" },
    keys: [{ at, values: [{ ...axis, value, rate: 0 }] }],
  });
  const question = (value: number, rig: IAutoMovieRig, rank?: number) => {
    const props = askPose(stateBodies({
      bodies: [{ fixed: true, rig, values: [{ ...axis, value }] }],
      statements: [wish(value), ...(rank === undefined ? [] : [{
        ...goalOnValue({ ...axis, at, body: "rotor", id: "compete", value: 0, spread: 0 }), rank,
      }])],
    }));
    return {
      ...props, costs: Float64Array.of(1),
      part: { ...props.part, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }] },
    };
  };
  const rig = createRowRig("rotor", ["bearing"]);
  const direct = question(18, rig);
  assert.deepEqual(settleJoint(direct), acceptStaged(solvePose(direct)));
  assert.equal(settleJoint(question(170, rig)), null);
  for (const rank of [9, 10, 11]) assert.equal(settleJoint(question(18, rig, rank)), null);
  assert.equal(settleJoint(question(18, {
    ...createRowRig("rotor", ["bearing", "hub"]),
    couplings: [{
      type: "sum", id: "together", range: { least: 0, most: 0 },
      terms: [{ coordinate: axis, factor: 1 }, { coordinate: { of: "hub", axis: "turn" }, factor: -1 }],
    }],
  })), null);
});

/** Compile the original wish, then collect the findings that only reporting can see. */
function play(wish: IAutoMovieStagingKeys, acceleration?: number) {
  const passes = bindPasses();
  const end = wish.keys.at(-1)!.at;
  const played = compileStagingMotion({
    passes, continues: null, rig: () => assert.fail("inline rig"),
    staging: {
      ...TRIAL_SETTING, id: "rotor", end,
      bodies: [placeBody(wish.body, createRowRig("joint", ["bearing"],
        acceleration === undefined ? {} : { acceleration }), { place: TRIAL_ORIGIN }, true)],
      statements: [...wish.keys.map((_, i) => momentAt(`t${i}`, i)), wish],
    },
  });
  if (!played.success) assert.fail(JSON.stringify(played.errors));
  return { motion: played.value.motion, ...reportPlayed(passes, played.value) };
}

test("an eased wish keeps its acceleration failure on repeat and recovers after the edit", () => {
  const turn = (angle: number) => play({
    type: "keys", id: "nod", body: "rotor", pace: { type: "eased" },
    keys: [0, angle].map((value, i) => ({
      at: atMoment(`t${i}`), values: [{ of: "bearing", axis: "turn", value, rate: 0 }],
    })),
  }, 32);
  const accepted = turn(2);
  const failed = turn(8);
  assert.deepEqual(accepted.findings, []);
  assert.ok(failed.findings.some(({ kind }) => kind === "missed"));
  assert.ok(failed.report.limits?.some(({ limit }) =>
    limit.field === "acceleration" && limit.limit.value === 32));
  assert.deepEqual(turn(8), failed);
  assert.deepEqual(turn(2), accepted);
});

test("a keyed draw depends on seed and body and survives a statement rename", () => {
  function crest(seed: number, id: string, body: string): number {
    const { motion, findings } = play({
      type: "keys", id, body, pace: { type: "keyed" },
      keys: [0, 1, 2].map((i) => ({
        at: atMoment(`t${i}`), values: [{
          of: "bearing", axis: "turn", rate: 0,
          value: i === 1 ? { type: "drawn", law: "even", mean: 18, deviation: 3, per: "body", key: "arc", seed } : 0,
        }],
      })),
    });
    assert.deepEqual(findings, []);
    const state = AutoMovieKinematicsMotionPlaying.state({ motion, second: 1, side: "right" });
    assert.ok(state.success);
    const sample = state.value.bodies[0]!.sample;
    assert.equal(sample.type, "present");
    return sample.values[0]!;
  }
  const first = crest(7, "nod", "rotor");
  const second = crest(8, "nod", "rotor");
  assert.notEqual(first, second);
  assert.equal(crest(8, "abc", "rotor"), second);
  assert.notEqual(crest(8, "abc", "next"), second);
  assert.equal(crest(7, "nod", "rotor"), first);
});
