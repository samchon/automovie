import assert from "node:assert/strict";
import { nclose, qclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { GAIT_BODY } from "../test/human-gait/GAIT_BODY";
import { standGait } from "../test/human-gait/standGait";
import type { IGaitPlan } from "./IGaitPlan";
import type { IStanceFoot } from "./IStanceFoot";
import type { IStancePlan } from "./IStancePlan";
import type { IStanceReference } from "./IStanceReference";
import { placeLevel } from "./placeLevel";
import { planFootwork } from "./planFootwork";
import { planWalk } from "./planWalk";
import { prepareGuide } from "./prepareGuide";
import { prepareStanceReference } from "./prepareStanceReference";
import { soleHeading } from "./soleHeading";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const still = standGait();

function measure(side: number): IStanceFoot {
  return {
    ankle: { position: { x: 0, y: 0.08, z: -0.08 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    heel: { x: 0, y: 0, z: -0.13 },
    ball: { x: 0, y: 0, z: 0.06 },
    toe: { x: 0, y: 0, z: 0.14 },
    breadth: 0.1,
    hip: { x: 0.09 * side, y: -0.02, z: -0.03 },
  };
}
const FEET: Readonly<Record<AutoMovieHumanSide, IStanceFoot>> = { left: measure(1), right: measure(-1) };

function accept(result: ReturnType<typeof planWalk>): IGaitPlan {
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}
function walk(entry: typeof still, to: IAutoMovieVector3): IGaitPlan {
  return accept(planWalk({ entry, body: GAIT_BODY, legs: [{ to }], gait: { froude: 0.25, swing: 0.8 } }));
}
/** A plan on the clock, led by its own guide unless another one is given. */
function follow(plans: readonly (Partial<IStancePlan> & { plan: IGaitPlan })[], entry: typeof still = still): IStanceReference {
  return prepareStanceReference({ performer: "a", entry, feet: FEET,
    plans: plans.map((plan): IStancePlan => ({ start: 0, action: "act", lift: 0.06, guide: prepareGuide(plan.plan.guide), ...plan })) });
}
function hold(seconds: number, contacts: IGaitPlan["contacts"] = []): IGaitPlan {
  return { seconds, contacts, events: [], end: still.root, guide: { type: "eased", knots: [{ second: 0, ...still.root }] } };
}
/** The sole's frame under an ankle. */
function sole(side: AutoMovieHumanSide, ankle: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
  return Rigid.prepareCompose(ankle)(Rigid.prepareRelative(FEET[side].ankle)({ position: ORIGIN, rotation: { x: 0, y: 0, z: 0, w: 1 } }));
}
/** The fastest that an ankle moves and turns, and the longest either changes over a step. */
function pace(reference: IStanceReference, start: number, end: number): { speed: number; turn: number } {
  const step: number = 1e-3;
  let speed: number = 0, turn: number = 0;
  for (const side of SIDES) for (let second: number = start; second < end; second += step) {
    const a = reference.foot(side, second).ankle, b = reference.foot(side, second + step).ankle;
    speed = Math.max(speed, V.distance(a.position, b.position) / step);
    turn = Math.max(turn, Q.angle(a.rotation, b.rotation) / Q.DEG2RAD / step);
  }
  return { speed, turn };
}

test("neither foot ever jumps, and a foot that bears keeps the point it bears on", () => {
  const plan = walk(still, { x: 0, y: 0, z: 4 });
  const reference = follow([{ start: 2, plan }]);
  const { speed, turn } = pace(reference, 1.9, 2.1 + plan.seconds);
  // A swinging foot goes some times as fast as the body, and no faster than a leg can.
  assert.ok(speed < 8 && turn < 900, `${speed} m/s, ${turn} degrees/s`);
  for (const contact of reference.contacts) {
    const side: AutoMovieHumanSide = contact.part === "leftFoot" ? "left" : "right";
    const { socket } = contact;
    assert.ok(typeof socket === "object" && socket.type === "point");
    const at = [0, 0.3, 0.7, 1].map((share: number): IAutoMovieVector3 => {
      const second: number = contact.start + (contact.end - contact.start) * share;
      const foot = reference.foot(side, second, share === 1 ? "left" : "right");
      assert.ok(foot.bears || contact.start === contact.end);
      return Rigid.preparePoint(foot.ankle)(socket.point);
    });
    for (const point of at) assert.ok(vclose(point, at[0]!, 1e-9) && nclose(point.y, 0, 1e-9));
  }
});

test("a walk lands on the heel and leaves over the ball with the toes down", () => {
  const plan = walk(still, { x: 0, y: 0, z: 6 });
  const reference = follow([{ plan }]);
  const stance = plan.contacts.filter((contact) => contact.effector === "leftFoot")[3]!;
  const landed = reference.foot("left", stance.start), left = reference.foot("left", stance.end, "left");
  function pitch(frame: IAutoMovieRigidTransform): number {
    return Math.asin(-Q.rotateVector(frame.rotation, { x: 0, y: 0, z: 1 }).y) / Q.DEG2RAD;
  }
  // The leg leans about 25 degrees to either side of a walker's stance.
  assert.ok(pitch(landed.ankle) < -8 && pitch(landed.ankle) > -35, `${pitch(landed.ankle)}`);
  assert.ok(pitch(left.ankle) > 8 && pitch(left.ankle) < 40, `${pitch(left.ankle)}`);
  assert.ok(nclose(left.toes, pitch(left.ankle), 1e-9) && landed.toes === 0);
  assert.ok(vclose(landed.point, Rigid.prepareLocalPoint(FEET.left.ankle)(FEET.left.heel), 1e-9));
  assert.ok(vclose(left.point, Rigid.prepareLocalPoint(FEET.left.ankle)(FEET.left.ball), 1e-9));
});

test("a swinging foot moves level only while it is clear of the floor", () => {
  const plan = walk(still, { x: 0, y: 0, z: 4 });
  const reference = follow([{ plan }]);
  const [before, after] = plan.contacts.filter((contact) => contact.effector === "rightFoot");
  let low: number = 0;
  for (let k = 0; k < 400; ++k) {
    const second: number = before!.end + (after!.start - before!.end) * (k + 0.5) / 400;
    // It leaves over the ball and lands on the heel.
    const point: IAutoMovieVector3 = k < 200 ? FEET.right.ball : FEET.right.heel;
    const [a, b] = [second - 1e-5, second + 1e-5].map((at: number): IAutoMovieVector3 =>
      Rigid.preparePoint(sole("right", reference.foot("right", at).ankle))(point));
    if (a!.y > 0.005) continue;
    ++low;
    // A part that rolls over the floor drags no faster than this.
    assert.ok(Math.hypot(b!.x - a!.x, b!.z - a!.z) / 2e-5 < 0.02, `${second}`);
  }
  assert.ok(low > 10);
});

test("a swing past a foot on the same line bows out by a foot's breadth", () => {
  const entry: typeof still = { ...still, feet: {
    left: placeLevel(ORIGIN, 0, ORIGIN), right: placeLevel({ x: 0, y: 0, z: -0.3 }, 0, ORIGIN),
  } };
  const plan = accept(planFootwork({ entry, body: GAIT_BODY, seconds: 1, steps: [
    { side: "right", land: 0.8, place: placeLevel({ x: 0, y: 0, z: 0.3 }, 0, ORIGIN) },
  ] }));
  const reference = follow([{ plan }], entry);
  const passing: IAutoMovieVector3[] = [];
  for (let second: number = 0; second < 0.8; second += 0.005) {
    const { position } = sole("right", reference.foot("right", second).ankle);
    if (Math.abs(position.z) < 0.03) passing.push(position);
  }
  assert.ok(passing.length > 0);
  for (const { x } of passing) assert.ok(x < -0.09 && x > -0.11, `${x}`);
  assert.ok(vclose(sole("right", reference.foot("right", 0.8).ankle).position, { x: 0, y: 0, z: 0.3 }, 0.02));
});

test("the root keeps its speed across the plans and over a gap between them", () => {
  const first = walk(still, { x: 0, y: 0, z: 2 });
  const second = walk(standGait({ x: 0.3, y: 0, z: 2.2 }, 20), { x: 0.3, y: 0, z: 5 });
  const third = walk(standGait({ x: 0.3, y: 0, z: 5 }, 0), { x: 2, y: 0, z: 5 });
  const middle: number = 1 + first.seconds, late: number = middle + second.seconds + 0.4;
  const reference = follow([{ start: 1, plan: first }, { start: middle, plan: second }, { start: late, plan: third }]);
  const step: number = 1e-5;
  for (let at: number = 1.001; at < late + third.seconds; at += 0.0037) {
    const { velocity, turning } = reference.root(at);
    const a = reference.root(at - step), b = reference.root(at + step);
    assert.ok(vclose(velocity, V.scale(V.subtract(b.position, a.position), 0.5 / step), 2e-2), `${at}`);
    assert.ok(nclose(turning, (b.heading - a.heading) / 2 / step, 1), `${at}`);
  }
  for (const joint of [middle, middle + second.seconds, late]) {
    const left = reference.root(joint, "left"), right = reference.root(joint, "right");
    assert.ok(vclose(left.position, right.position, 1e-9) && nclose(left.heading, right.heading, 1e-9));
    assert.ok(vclose(left.velocity, right.velocity, 1e-9) && nclose(left.turning, right.turning, 1e-9));
  }
  assert.ok(pace(reference, 1, late + third.seconds).speed < 8);
});

test("a foot that turns freely pivots on its ball while the other one goes round with the body", () => {
  const plan = hold(1, [{ effector: "leftFoot", start: 0, end: 1, place: still.feet.left, turn: "free" }]);
  const reference = follow([{ plan, guide: (second) =>
    ({ position: still.root.position, velocity: ORIGIN, heading: 180 * second, turning: 180 }) }]);
  const from = reference.foot("left", 0).ankle;
  const ball: IAutoMovieVector3 = Rigid.preparePoint(sole("left", from))(FEET.left.ball);
  for (const second of [0.2, 0.5, 0.9]) {
    const planted = sole("left", reference.foot("left", second).ankle);
    assert.ok(vclose(Rigid.preparePoint(planted)(FEET.left.ball), ball, 1e-9));
    assert.ok(nclose(soleHeading(planted) - GAIT_BODY.toeOut, 180 * second, 1e-6));
    // The free foot keeps its distance to the root.
    const free = sole("right", reference.foot("right", second).ankle);
    assert.ok(nclose(V.distance(free.position, still.root.position), V.distance(still.feet.right.position, still.root.position), 1e-9));
  }
  assert.deepEqual(reference.contacts.map(({ part, kind }) => [part, kind]), [["leftFoot", "pivot"]]);
  assert.ok(!reference.foot("right", 0.5).bears);
});

test("a foot that lands somewhere else in a turned body goes round and not through the other leg", () => {
  const turned = standGait({ x: 0.2, y: 0, z: 0 }, 180);
  // The body stands over the foot that it turns on.
  const over: IAutoMovieVector3 = { ...still.root.position, x: 0.1 };
  const plan: IGaitPlan = hold(1, [
    { effector: "leftFoot", start: 0, end: 1, place: still.feet.left, turn: "free" },
    { effector: "rightFoot", start: 0, end: 0.1, place: still.feet.right, turn: "held" },
    { effector: "rightFoot", start: 0.9, end: 1, place: turned.feet.right, turn: "held" },
  ]);
  const reference = follow([{ plan, guide: (second) => {
    const u: number = Math.min(1, Math.max(0, (second - 0.1) / 0.8));
    return { position: over, velocity: ORIGIN, heading: 180 * u * u * (3 - 2 * u), turning: 0 };
  } }], { ...still, root: { position: over, heading: 0 } });
  for (let second: number = 0.1; second < 0.9; second += 0.02) {
    const [a, b] = SIDES.map((side) => sole(side, reference.foot(side, second).ankle).position);
    const apart: number = Math.hypot(a!.x - b!.x, a!.z - b!.z);
    assert.ok(apart > 0.09, `${apart} at ${second}`);
  }
  assert.ok(pace(reference, 0, 1).speed < 8);
});

test("a sole that bears at another place at once slides there", () => {
  const moved = placeLevel({ x: 0.1, y: 0, z: 0.1 }, GAIT_BODY.toeOut, ORIGIN);
  const plan = hold(1, [
    { effector: "leftFoot", start: 0, end: 0.4, place: still.feet.left, turn: "held" },
    { effector: "leftFoot", start: 0.4, end: 1, place: moved, turn: "held", slide: 0.2 },
    { effector: "rightFoot", start: 0, end: 1, place: still.feet.right, turn: "held" },
  ]);
  const reference = follow([{ plan }]);
  assert.ok(vclose(sole("left", reference.foot("left", 0.4).ankle).position, still.feet.left.position, 1e-9));
  const half = sole("left", reference.foot("left", 0.5).ankle);
  assert.ok(vclose(half.position, V.prepareLerp(still.feet.left.position, moved.position)(0.5), 1e-9));
  assert.ok(vclose(sole("left", reference.foot("left", 0.6).ankle).position, moved.position, 1e-9));
  assert.ok(reference.foot("left", 0.5).bears);
  assert.deepEqual(reference.contacts.filter(({ part }) => part === "leftFoot").map(({ kind, start, end }) => [kind, start, end]),
    [["plant", 0, 0.4], ["bear", 0.4, 0.4 + 0.2], ["plant", 0.4 + 0.2, 1]]);
});

test("a step in and back restores the stance, and each row names its action and support", () => {
  const ahead = placeLevel({ x: 0.1, y: 0, z: 0.4 }, 0, ORIGIN);
  const plan = accept(planFootwork({ entry: still, body: GAIT_BODY, seconds: 1, steps: [
    { side: "left", land: 0.3, place: ahead }, { side: "left", leave: 0.6, land: 0.9, place: still.feet.left },
  ] }));
  const reference = follow([{ start: 3, plan, action: "jab", support: () => ({ kind: "prop", subject: "ring" }) }]);
  assert.ok(vclose(sole("left", reference.foot("left", 4).ankle).position, still.feet.left.position, 1e-9));
  assert.ok(qclose(reference.foot("left", 4).ankle.rotation, reference.foot("left", 2).ankle.rotation, 1e-9));
  for (const row of reference.contacts) {
    assert.equal(row.action, "jab");
    assert.deepEqual(row.support, { kind: "prop", subject: "ring" });
  }
  // The events lie on the film's clock, and every row starts and ends on a key.
  assert.deepEqual(reference.events.map((event) => event.second), [3.3, 3.9]);
  for (const row of reference.contacts)
    assert.ok(reference.keys.includes(row.start) && reference.keys.includes(row.end));
});
