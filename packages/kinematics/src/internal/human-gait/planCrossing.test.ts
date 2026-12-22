import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type { IAutoMovieMotionHumanSupport, IAutoMovieRigidTransform } from "@automovie/interface";
import { test } from "vitest";

import { CLIMB_BODY as BODY } from "../test/human-gait/CLIMB_BODY";
import { standGait } from "../test/human-gait/standGait";
import type { IGaitContact } from "./IGaitContact";
import type { IGaitPlan } from "./IGaitPlan";
import { layHandholds } from "./layHandholds";
import { planCrossing } from "./planCrossing";
import { prepareGuide } from "./prepareGuide";

type Part = IAutoMovieMotionHumanSupport.Part;
type Held = ReadonlyMap<Part, IAutoMovieRigidTransform | null>;

const HIGH: number = 2.6;
const HANG: number = BODY.reach - BODY.stand;
function hold(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: HIGH, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}
const HOLDS: readonly IAutoMovieRigidTransform[] = [0, 0.4, 0.8, 1.2].map(hold);
type Props = Parameters<typeof planCrossing>[0];
function cross(style: Props["style"], held: Held, holds: Props["holds"] = HOLDS, more: Partial<Props> = {}) {
  return planCrossing({ root: { position: { x: 0, y: HIGH - HANG, z: 0 }, heading: 0 }, held, holds, style, body: BODY, ...more });
}
function answer(...args: Parameters<typeof cross>): IGaitPlan {
  const result = cross(...args);
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}
function bearing(plan: IGaitPlan, second: number): Part[] {
  return plan.contacts.filter(({ start, end }) => start <= second && second < end).map(({ effector }) => effector);
}
function xs(contacts: readonly IGaitContact[], part: Part): number[] {
  return contacts.filter(({ effector }) => effector === part).map(({ place }) => place!.position.x);
}
const ONE: Held = new Map([["rightHand", HOLDS[0]!]]);

test("swinging hands alternate, each for half a pendulum's period", () => {
  const plan = answer("swing", ONE);
  const half = Math.PI * Math.sqrt((BODY.reach - BODY.centre) / Gravity.STANDARD);
  assert.ok(nclose(plan.seconds, 3 * half, 1e-12));
  // Nine people held each rung for 0.62 to 1.22 s (Young et al. 2023, table 1).
  assert.ok(half > 0.62 && half < 1.22);
  assert.deepEqual(xs(plan.contacts, "leftHand"), [0.4, 1.2]);
  assert.deepEqual(xs(plan.contacts, "rightHand"), [0, 0.8]);
  for (let k = 0; k < 90; ++k) assert.equal(bearing(plan, plan.seconds * (k + 0.5) / 90).length, 1);
  // The body turns back midway between two holds and ends under the last.
  assert.ok(vclose(prepareGuide(plan.guide)(half).position, { x: 0.2, y: HIGH - HANG, z: 0 }, 1e-12));
  assert.ok(vclose(plan.end.position, { x: 1.2, y: HIGH - HANG, z: 0 }, 1e-12));
  // Unequal holds take equal times, and a declared window is shared alike.
  const uneven = answer("swing", ONE, [0, 0.3, 0.9].map(hold), { seconds: 4 });
  assert.deepEqual(uneven.events.filter(({ name }) => name.startsWith("move")).map(({ second }) => second), [2, 4]);
});

test("still hands never leave the body on none and keep their order", () => {
  const plan = answer("still", ONE);
  assert.deepEqual(xs(plan.contacts, "leftHand"), [0.4, 0.8, 1.2]);
  assert.deepEqual(xs(plan.contacts, "rightHand"), [0, 0.4, 0.8]);
  for (let k = 0; k < 90; ++k) assert.ok(bearing(plan, plan.seconds * (k + 0.5) / 90).length >= 1);
  assert.equal(plan.contacts.filter(({ end }) => end === plan.seconds).length, 2);
  // Control: a body on both hands leads with the hand on the side it travels to.
  const both: Held = new Map([["rightHand", hold(-0.4)], ["leftHand", HOLDS[0]!]]);
  assert.equal(answer("still", both).events[0]!.name, "leftHandRelease1");
  const back = [0, -0.4, -0.8].map(hold);
  assert.equal(answer("still", new Map([["rightHand", HOLDS[0]!], ["leftHand", hold(0.4)]]), back).events[0]!.name,
    "rightHandRelease1");
});

test("a hooked crossing mounts from the ground and holds by three limbs", () => {
  const { root, feet } = standGait();
  const held: Held = new Map([["leftFoot", feet.left], ["rightFoot", feet.right]]);
  const holds = [0, 0.4, 0.8].map((x) => ({ ...hold(x), position: { x, y: 2, z: 0 } }));
  const plan = answer("hooked", held, holds, { root });
  assert.deepEqual(plan.events.filter(({ name }) => /Contact\d/.test(name)).map(({ name }) => name), [
    "rightHandContact1", "leftHandContact1", "leftFootContact1", "rightFootContact1",
    "leftHandContact2", "rightHandContact2", "leftFootContact2", "rightFootContact2",
  ]);
  const on = plan.events.find(({ name }) => name === "leftHandContact1")!.second;
  for (let k = 0; k < 90; ++k) assert.ok(bearing(plan, on + (plan.seconds - on) * (k + 0.5) / 90).length >= 3);
  // The pose decides where a foot hooks.
  assert.ok(plan.contacts.filter(({ effector, start }) => effector.endsWith("Foot") && start > 0)
    .every(({ place }) => place === null));
  assert.equal(plan.contacts.filter(({ end }) => end === plan.seconds).length, 4);
});

test("holds along a bar divide the crossing by an arm's length", () => {
  const bar = { frame: hold(0), length: 4 };
  const laid = layHandholds({ bar, from: { x: -1, y: 0, z: 0 }, along: 1.5, body: BODY });
  assert.ok(laid.success);
  // An arm of 0.65 m asks for three steps of half a metre.
  assert.deepEqual(laid.value.map(({ position }) => position.x), [-1, -0.5, 0, 0.5]);
  assert.equal(layHandholds({ bar, from: { x: 0, y: 0, z: 0 }, along: -1.3, body: BODY }).success, true);
  const past = layHandholds({ bar, from: { x: 1, y: 0, z: 0 }, along: 1, body: BODY });
  assert.ok(!past.success);
  assert.match(past.errors[0]!.reason, /0\.05/);
});

test("a hold past the span of both arms is refused by its distance", () => {
  const refused = cross("swing", ONE, [0, 1.4].map(hold));
  assert.ok(!refused.success);
  assert.match(refused.errors[0]!.reason, /0\.(1|09)/);
  assert.ok(cross("swing", ONE, [0, 1.29].map(hold)).success);
});
