import type { IAutoMovieResolvedSpan, IAutoMovieRigFreedom } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISolvedKnot } from "./ISolvedKnot";
import { prepareJointReach } from "./prepareJointReach";

function prepare(freedom: Partial<IAutoMovieRigFreedom>) {
  const rig = drawChain("arm", [{ length: 1, freedom }]);
  const timed = timeStaging({
    ...TRIAL_SETTING,
    id: "travel",
    end: atMoment("end"),
    bodies: [placeBody("arm", rig)],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const interval = { start: 0, end: 1 };
  const span: IAutoMovieResolvedSpan = {
    interval, violated: interval, worst: 0, violations: new Int32Array(), statements: new Int32Array(),
    seconds: Float64Array.of(0, 1), unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
  };
  return prepareJointReach(timed, span);
}

function turned(second: number, value: number): ISolvedKnot {
  const still = { x: 0, y: 0, z: 0 };
  return {
    second, asked: [], parts: [],
    pose: { bodies: [{
      body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(value), rates: Float64Array.of(0),
      velocity: { linear: still, angular: still },
    }] },
  };
}

test("a multi-axis name shared with a single joint cannot identify an impossible speed", () => {
  const axis = { motion: "turn" as const, range: { least: -90, most: 90 }, speed: 1, rest: 0 };
  const rig = drawChain("arm", [
    { length: 1, motion: { type: "axes", axes: [
      { ...axis, id: "x", direction: { x: 1, y: 0, z: 0 } },
      { ...axis, id: "y", direction: { x: 0, y: 1, z: 0 } },
    ] } },
    { length: 1, freedom: { speed: 20 } },
  ]);
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "alias", end: atMoment("end"),
    bodies: [placeBody("arm", { ...rig, joints: rig.joints!.map((joint, i) => ({ ...joint, id: i ? "j.x" : "j" })) })],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const interval = { start: 0, end: 1 };
  const travel = prepareJointReach(timed, {
    interval, violated: interval, worst: 0, violations: new Int32Array(), statements: new Int32Array(),
    seconds: Float64Array.of(0, 1), unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
  });
  assert.deepEqual(travel!.unreachable([turned(0, 0), turned(1, 2)]), [
    { start: 0, end: 1, body: 0, part: "j.x", ambiguous: true },
  ]);
});

test("a joint can reach both neighbours at its speed but cannot bridge a wider gap", () => {
  const travel = prepare({ speed: 20 });
  assert.ok(travel);
  const left = turned(0, -10);
  const right = turned(1, 10);
  assert.deepEqual(travel.between(0.25, left, right), {
    from: left.pose, over: 0.25, other: { from: right.pose, over: 0.75 }, jointsOnly: true,
  });
  assert.deepEqual(travel.unreachable([left, turned(0.25, -5), right]), []);
  assert.deepEqual(travel.unreachable([left, turned(0.25, -4.99), right]), [
    { body: 0, part: "joint-1", start: 0, end: 0.25 },
  ]);
  const absent = { ...left, pose: { bodies: [] } };
  assert.deepEqual(travel.between(0.25, absent, right), { from: right.pose, over: 0.75, jointsOnly: true });
  assert.deepEqual(travel.unreachable([absent, right]), []);
});

test("a joint without a speed or with a periodic turn cannot prove a gap", () => {
  assert.equal(prepare({}), null);
  assert.equal(prepare({ speed: 20, range: { least: -180, most: 180 } }), null);
});

test("joint acceleration takes the tangent on the connected side without declaring a speed miss", () => {
  const travel = prepare({ acceleration: 8 })!;
  const left = turned(0, 0);
  const right = { ...turned(1, 2), before: turned(1, 2).pose };
  right.before.bodies[0]!.rates![0] = 4;
  assert.deepEqual(travel.between(0.75, left, right), {
    from: left.pose, over: 0.75, direction: 1, jointsOnly: true,
    other: { from: right.before, over: 0.25, direction: -1 },
  });
  assert.deepEqual(travel.unreachable([left, right]), []);
});

test("a gap that a joint crosses within its speed is strained where its acceleration cannot gain the way", () => {
  const travel = prepare({ speed: 1080, acceleration: 10800 })!;
  const at = (second: number, value: number, rate: number): ISolvedKnot => {
    const knot = turned(second, value);
    knot.pose.bodies[0]!.rates![0] = rate;
    return knot;
  };
  // Eight milliseconds at full speed are 8.64 degrees. From rest to rest the acceleration gives
  // a quarter of 10800 times their square, which is 0.1728.
  const gap = { start: 0.5, end: 0.508 };
  for (const sign of [-1, 1]) {
    const wide = [at(gap.start, 0, 0), at(gap.end, 6 * sign, 0)];
    assert.deepEqual(travel.unreachable(wide), []);
    assert.deepEqual(travel.strained(wide), [gap]);
    assert.deepEqual(travel.strained([at(gap.start, 0, 0), at(gap.end, 0.17 * sign, 0)]), []);
    // A way that is passed at an even rate needs no acceleration.
    assert.deepEqual(travel.strained([at(gap.start, 0, 750 * sign), at(gap.end, 6 * sign, 750 * sign)]), []);
    // The rate alone changes by 86.4 at most.
    assert.deepEqual(travel.strained([at(gap.start, 0, 0), at(gap.end, 0.4 * sign, 100 * sign)]), [gap]);
  }
  // The incoming side of the later knot and the outgoing one of the earlier one count.
  const [left, right] = [at(gap.start, 0, 0), at(gap.end, 0, 900)];
  assert.deepEqual(travel.strained([left, right]), [gap]);
  assert.deepEqual(travel.strained([left, { ...right, before: at(gap.end, 0, 0).pose }]), []);
  assert.deepEqual(travel.strained([{ ...left, before: right.pose }, at(gap.end, 0, 0)]), []);
  // Without a rate, or without a limit of the acceleration, nothing is proven.
  const bare = at(gap.end, 6, 0);
  assert.deepEqual(travel.strained([left, { ...bare, pose: { bodies: bare.pose.bodies.map((one) => ({ ...one, rates: null })) } }]), []);
  assert.deepEqual(prepare({ speed: 1080 })!.strained([left, bare]), []);
});

test("a speed cap cuts the distance a joint can gain under acceleration from rest to rest", () => {
  const travel = prepare({ speed: 1, acceleration: 4 })!;
  const uncapped = prepare({ acceleration: 4 })!;
  for (const sign of [-1, 1]) {
    const knots = [turned(0, 0), turned(1, 0.9 * sign)];
    assert.deepEqual(travel.unreachable(knots), []);
    assert.deepEqual(uncapped.strained(knots), []);
    // Ramping up and down takes a quarter second each. With the 1 ms clock allowance
    // the speed becomes 1.001 and the two ramps still cost 1.001² / (4 * 1.001²).
    assert.deepEqual(travel.strained([turned(0, 0), turned(1, 0.7509 * sign)]), []);
    assert.deepEqual(travel.strained(knots), [{ start: 0, end: 1 }]);
    assert.deepEqual(travel.strained([turned(0, 0), turned(1, 0.7511 * sign)]), [{ start: 0, end: 1 }]);
  }
});

test("a neighbour can press a joint by its tangent without exhausting the speed", () => {
  const travel = prepare({ speed: 20, acceleration: 8 })!;
  const trial = turned(0.5, 0);
  const knot: ISolvedKnot = {
    ...trial,
    parts: [{
      pose: trial.pose, rounds: 1, eased: false, stopped: "settled", limits: [],
      answers: [{ statement: 0, pair: -1, part: "y", outcome: {
        type: "nearest", remains: { value: 0.01, unit: "m" },
        against: [{ type: "limit", body: "arm", part: "joint-1", field: "acceleration",
          limit: { value: 8, unit: "deg/s2" } }],
      } }],
    }],
  };
  for (const sign of [-1, 1]) {
    // Each neighbour lies one degree away. The one moving at two degrees
    // per second reaches the trial without accelerating. The other needs 8.
    const left = turned(0, -sign);
    const right = turned(1, sign);
    const coming = turned(1, sign);
    coming.pose.bodies[0]!.rates![0] = 2 * sign;
    const free = (second: number) => second === 0.5;
    assert.deepEqual(travel.pressed([left, knot, right], free), [{ by: 0, run: [0.5] }, { by: 1, run: [0.5] }]);
    assert.deepEqual(travel.pressed([left, knot, { ...right, before: coming.pose }], free), [{ by: 0, run: [0.5] }]);
    left.pose.bodies[0]!.rates![0] = 2 * sign;
    assert.deepEqual(travel.pressed([left, knot, right], free), [{ by: 1, run: [0.5] }]);
    assert.deepEqual(travel.pressed([left, knot, right], () => false), []);
  }
});

test("a speed just inside the clock allowance keeps both knots available", () => {
  const travel = prepare({ speed: 20 })!;
  // Twenty degrees per second over one second plus the trial's 1 ms.
  assert.deepEqual(travel.unreachable([turned(0, 0), turned(1, 20.015)]), []);
  assert.deepEqual(travel.unreachable([turned(0, 0), turned(1, 20.025)]), [
    { body: 0, part: "joint-1", start: 0, end: 1 },
  ]);
  assert.deepEqual(travel.unreachable([turned(1, 0), turned(1, 1)]), []);
});

test("a reach reads the outgoing left pose and the incoming right pose", () => {
  const travel = prepare({ speed: 20 })!;
  const left = { ...turned(0, 0), before: turned(0, 0).pose };
  const right = { ...turned(1, 10), before: turned(1, 10).pose };
  right.before.bodies[0]!.rates![0] = -3;
  left.before.bodies[0]!.rates![0] = 4;
  const query = travel.between(0.5, left, right);
  assert.equal(query?.from, left.pose);
  assert.equal(query?.other?.from, right.before);
  assert.deepEqual(travel.unreachable([left, right]), []);
});
