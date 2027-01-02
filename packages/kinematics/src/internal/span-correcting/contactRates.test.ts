import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISolvedKnot } from "./ISolvedKnot";
import { boundContactRates } from "./boundContactRates";
import { landFreeRate } from "./landFreeRate";

function stage(landing: boolean, explicit: boolean, begin = false) {
  return timeStaging({
    ...TRIAL_SETTING, id: "grip", end: atMoment("end"),
    bodies: [placeBody("arm", drawChain("arm", [{ length: 1 }]))],
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
      meetAt("held", spanOf(atMoment(landing ? "middle" : "begin"), atMoment("end")), TRIAL_WORLD, onBody("arm", "tip"),
        begin ? { begin: { over: 0 } } : {}),
      { type: "keys", id: "angles", body: "arm", pace: { type: "keyed" }, keys: [
        { at: atMoment("begin"), values: [{ of: "joint-1", axis: "turn", value: 0 }] },
        { at: atMoment("middle"), values: [{ of: "joint-1", axis: "turn", value: 1, ...(explicit && { rate: 0 }) }] },
      ] },
    ],
  });
}

test("a contact tangent can change only at an unprescribed interior rate that breaks a stop", () => {
  const open = { body: 0, coordinates: Int32Array.of(0), root: false };
  const timed = stage(false, false);
  for (const sign of [1, -1]) {
    const knots = [0, 1, 2].map((second): ISolvedKnot => ({
      second, asked: [], parts: [],
      pose: { bodies: [{ body: 0, root: TRIAL_ORIGIN, velocity: null,
        values: Float64Array.of(second), rates: Float64Array.of(second === 1 ? sign * 1e6 : 0) }] },
    }));
    const changed = boundContactRates(timed, open, knots);
    assert.equal(changed[1]!.pose.bodies[0]!.rates![0], 1);
    assert.equal(knots[1]!.pose.bodies[0]!.rates![0], sign * 1e6);
    assert.equal(boundContactRates(timed, open, changed), changed);
    assert.equal(boundContactRates(stage(false, true), open, knots), knots);
    assert.equal(changed[0], knots[0]);
    assert.equal(changed[2], knots[2]);
  }
});

test("adjacent contact tangents that each break the shared interval are repaired together", () => {
  const open = { body: 0, coordinates: Int32Array.of(0), root: false };
  const timed = stage(false, false);
  const fixed = stage(false, true);
  for (const sign of [1, -1]) {
    const knots = [0, 0.5, 1, 2].map((second): ISolvedKnot => ({
      second, asked: [], parts: [],
      pose: { bodies: [{ body: 0, root: TRIAL_ORIGIN, velocity: null,
        values: Float64Array.of(second), rates: Float64Array.of(second > 0 && second < 2 ? sign * 1e6 : 0) }] },
    }));
    const rates = (list: readonly ISolvedKnot[]) => list.map((one) => one.pose.bodies[0]!.rates![0]);
    const changed = boundContactRates(timed, open, knots);
    assert.deepEqual(rates(changed), [0, 1, 1, 0]);
    assert.deepEqual(rates(knots), [0, sign * 1e6, sign * 1e6, 0]);
    assert.equal(changed[0], knots[0]);
    assert.equal(changed[3], knots[3]);
    assert.equal(boundContactRates(timed, open, changed), changed);
    assert.equal(boundContactRates(fixed, open, knots), knots);
    const cut = knots.map((one, i) => i === 2 ? { ...one, before: one.pose } : one);
    assert.equal(boundContactRates(timed, open, cut), cut);
  }
});

test("contact tangents preserve an unresolved fixed side and never trade one signed excess for another", () => {
  const open = { body: 0, coordinates: Int32Array.of(0), root: false };
  const timed = stage(false, false);
  const knots = (speeds: readonly number[]) => speeds.map((speed, index): ISolvedKnot => ({
    second: index / 2, asked: [], parts: [],
    pose: { bodies: [{ body: 0, root: TRIAL_ORIGIN, velocity: null,
      values: Float64Array.of(0), rates: Float64Array.of(speed) }] },
  }));
  const rates = (list: readonly ISolvedKnot[]) => list.map((one) => one.pose.bodies[0]!.rates![0]);
  for (const v of [-1e6, 1e6]) {
    for (const input of [[0, v, -v, v], [v, -v, v, 0]]) {
      const initial = knots(input);
      const changed = boundContactRates(timed, open, initial);
      assert.deepEqual(rates(changed), [input[0], 0, 0, input[3]]);
      assert.equal(changed[0], initial[0]);
      assert.equal(changed[3], initial[3]);
      assert.deepEqual(rates(initial), input);
      assert.equal(boundContactRates(timed, open, changed), changed);
    }
    // With equal outgoing and fixed rates the original negative lobe
    // is shallower than it would be with a zero outgoing rate.
    const opposed = knots([0, v, v, v]);
    assert.equal(boundContactRates(timed, open, opposed), opposed);
  }
});

test("a landing can ease the incoming rate without replacing a stated rate or leaving the range", () => {
  const sum: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 3, -2),
  };
  const limits = { least: -170, most: 170, speed: Infinity, acceleration: Infinity };
  const timed = stage(true, false);
  const candidate = landFreeRate(timed, 0, 0, sum, limits);
  assert.ok(candidate);
  assert.equal(evaluateStagedCurve(candidate, 1, 1)[0], 1.5);
  assert.equal(evaluateStagedCurve(candidate, 1)[0], 1);
  assert.equal(evaluateStagedCurve(sum, 1, 1)[0], 0);
  assert.equal(landFreeRate(timed, 0, 0, sum, { ...limits, most: 0.9 }), null);
  assert.equal(landFreeRate(stage(true, true), 0, 0, sum, limits), null);
  assert.equal(landFreeRate(stage(false, false), 0, 0, sum, limits), null);
  // A generated pair may be present in the edition even when its other
  // occurrence is absent on this leg. It must not prescribe a landing.
  const cut = AutoMovieKinematicsPhaseCut.bindAttachments([
    { id: "held", pair: "arm and support", base: "arm" },
    { id: "earlier", pair: "arm and support", base: "arm" },
  ]);
  for (const begin of [false, true, false]) {
    const one = stage(true, false, begin);
    const { seconds, missed } = one.schedule;
    const schedule = acceptStaged(cut({ staging: one.staging, seconds, missed }));
    const incoming = landFreeRate({ ...one, schedule }, 0, 0, sum, limits);
    assert.deepEqual(incoming, begin ? null : candidate);
  }
});
