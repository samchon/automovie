import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { layAdded } from "../frame-adding/layAdded";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { IPosedTarget } from "./IPosedTarget";
import { indexArrivals } from "./indexArrivals";
import { listArrivals } from "./listArrivals";
import { nearTarget } from "./nearTarget";
import { planApproaches } from "./planApproaches";
import { poseTarget } from "./poseTarget";
import { preparePostures } from "./preparePostures";
import { ratedPose } from "./ratedPose";

function row(count: number) {
  const names = Array.from({ length: count }, (_, i) => `joint-${i}`);
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "row", end: atMoment("end"),
    bodies: [placeBody("row", createRowRig("row", names), {}, true)],
    statements: [
      momentAt("start", 0), momentAt("meet", 1), momentAt("end", 2),
      ...names.map((of, i) => goalOnValue({
        id: `reach-${i}`, body: "row", of, axis: "turn", value: i + 1, spread: 0, at: atMoment("meet"),
      })),
    ],
  });
  const pose = { bodies: [{
    body: 0, root: TRIAL_ORIGIN, velocity: null, rates: null,
    values: Float64Array.from(names, (_, i) => i + 1),
  }] };
  const target = (second: number, coordinates: Int32Array): IPosedTarget => {
    const own = [{ body: 0, root: false, coordinates }];
    return {
      second, open: own, roots: [], laid: own, near: pose, statements: [], starts: () => "rest",
      knot: { second, pose, asked: [], parts: [] },
    };
  };
  return { timed, target, names };
}

test.each([16, 32])("planning %i independent targets visits their laid freedoms once", (count) => {
  const { timed, target, names } = row(count);
  const order = names.map((_, i) => (5 * i + 1) % count);
  let reads = 0;
  const targets = order.map((coordinate, i) => {
    const one = target((i + 1) / count, Int32Array.of(coordinate));
    return { ...one, get laid() {
      ++reads;
      return one.laid;
    } };
  });
  const plans = planApproaches(timed, 0, targets);
  assert.deepEqual(plans.map(({ freedom, meets }) => [freedom, ...meets.map(({ target }) => target)]),
    order.map((freedom, i) => [freedom, i]));
  assert.ok(reads >= count && reads <= 2 * count, String(reads));
  let visits = 0;
  const watched = plans.map((plan) => ({
    ...plan,
    get meets() {
      ++visits;
      return plan.meets;
    },
  }));
  const slots = indexArrivals(watched);
  for (let i = 0; i < count; ++i)
    assert.deepEqual(slots(i), [{ plan: i, place: 0 }]);
  assert.equal(visits, count);
});

test.each([1, 2, 16, 32])("arrivals of %i freedoms at one second read one departure pose", (count) => {
  const { timed, target, names } = row(count);
  const targets = [target(1, Int32Array.from(names, (_, i) => i))];
  const plans = planApproaches(timed, 0, targets);
  const interval = { start: 0, end: 2 };
  let reads = 0;
  const place = standCurve("place", [0, 0, 0], interval);
  const pieces: IAutoMovieResolvedPieces[] = [{
    body: 0, interval, holder: -1, still: new Float64Array(count), coordinates: names.map(() => null),
    get place() {
      ++reads;
      return place;
    },
    attitude: standCurve("attitude", [0, 0, 0, 1], interval),
  }];
  const added = layAdded(timed, pieces, null);
  reads = 0;
  const arrivals = acceptStaged(listArrivals(timed, { pieces, added }, targets, plans, 0));
  assert.deepEqual(arrivals.map(({ freedom, way, seconds }) => [freedom, ...way, seconds]),
    names.map((_, i) => [i, i + 1, 1]));
  assert.equal(reads, 1);
});

test.each([16, 32])("opening %i joints reads each earlier target once", (count) => {
  const { timed, target, names } = row(count);
  const base = acceptStaged(layBase(timed));
  const prior = names.map((_, i) => target((i + 1) / (count + 1), Int32Array.of(i)));
  const current = {
    ...target(1, Int32Array.from(names, (_, i) => i)),
    statements: timed.staging.statements.flatMap(({ statement }, i) => statement.type === "goal" ? [i] : []),
  };
  let reads = 0;
  const watched = prior.map((one) => ({
    ...one,
    get laid() {
      ++reads;
      return one.laid;
    },
  }));
  const result = acceptStaged(poseTarget(timed, base, current, watched, prior.map(({ knot }) => knot), []));
  assert.ok(result);
  assert.deepEqual(result.knot.pose.bodies[0]!.values, current.knot.pose.bodies[0]!.values);
  assert.equal(reads, count);
});

test("a pass keeps coincident answers in solve order and restricts a hold to its own joint", () => {
  const { timed, target } = row(2);
  const solve = (second: number, coordinate: number, index: number) => {
    const one = target(second, Int32Array.of(coordinate));
    return { ...one.knot, asked: [{
      unknowns: one.open, statements: Int32Array.of(index), after: new Int32Array(),
    }] };
  };
  const old = solve(1, 0, 0);
  const first = solve(1, 0, 1);
  const late = solve(1.5, 1, 0);
  const solved = [late, first];
  const pass = preparePostures(timed.staging, [], [old], solved);
  assert.equal(pass(1).before(1), undefined);
  assert.equal(pass(2).latest(0, 0)?.knot, old);
  assert.equal(pass(2).latest(0, 0, 0)?.knot, old);
  assert.equal(pass(2).latest(0, 0, 1)?.knot, first);
  assert.equal(pass(2).latest(0, 1, 1), undefined);
  assert.equal(pass(2).metSince(0, 1), true);
  assert.equal(pass(1.5).metSince(0, 1), false);
  const next = solve(1.25, 0, 1);
  solved.push(solve(1, 0, 1), next);
  assert.equal(pass(1.25).before(1.25), first);
  assert.equal(pass(2).solvedAt(1), first);
  assert.equal(pass(2).latest(0, 0, 1)?.knot, next);
  assert.deepEqual(pass(2).previous(target(2, Int32Array.of(0, 1)).open), [late, next]);
});

function neighbours(count: number) {
  const rig = createRowRig("hinge", ["joint"]);
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "neighbours", end: atMoment("end"),
    bodies: Array.from({ length: count }, (_, i) => placeBody(`body-${i}`, rig, {}, true)),
    statements: [momentAt("start", 0), momentAt("end", 2)],
  });
  const base = acceptStaged(layBase(timed));
  const { target } = row(1);
  return { timed, base, one: target(1, Int32Array.of(0)) };
}

test.each([16, 32])("rating one hinge among %i bodies reads just its place", (count) => {
  const { timed, base, one } = neighbours(count);
  let reads = 0;
  const pieces = base.pieces.map((piece) => ({
    ...piece,
    get place() {
      ++reads;
      return piece.place;
    },
  }));
  const rated = acceptStaged(ratedPose(timed, { ...base, pieces }, one, [], 1));
  assert.equal(rated.bodies.length, 1);
  assert.deepEqual(rated.bodies[0]!.rates, Float64Array.of(0));
  assert.equal(reads, 1);
});

test.each([16, 32])("starting %i bodies visits each previous body once", (count) => {
  const { timed, base, one } = neighbours(count);
  let reads = 0;
  const bodies = Array.from({ length: count }, (_, i) => ({
    ...one.near.bodies[0]!,
    get body() {
      ++reads;
      return count - 1 - i;
    },
    values: Float64Array.of(count - i),
  }));
  const previous = { ...one.knot, second: 0, pose: { bodies } };
  const near = acceptStaged(nearTarget(timed, base.pieces, { ...one, open: [] }, () => false, () => false, [previous]));
  assert.deepEqual(near.bodies.map(({ values }) => values[0]), Array.from({ length: count }, (_, i) => i + 1));
  assert.equal(reads, count);
});
