import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { layAdded } from "../frame-adding/layAdded";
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
import { indexArrivals, listArrivals } from "./listArrivals";
import { planApproaches } from "./planApproaches";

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
