import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { GAIT_BODY } from "../test/human-gait/GAIT_BODY";
import { standGait } from "../test/human-gait/standGait";
import type { IGaitKnot } from "./IGaitKnot";
import type { IGaitManner } from "./IGaitManner";
import type { IGaitPlan } from "./IGaitPlan";
import { meetPath } from "./meetPath";
import { offsetPath } from "./offsetPath";
import { planPursuit } from "./planPursuit";
import { planWalk } from "./planWalk";
import { prepareGuide } from "./prepareGuide";
import { resolveStepLength } from "./resolveStepLength";
import { soleHeading } from "./soleHeading";

const NORMAL: IGaitManner = { froude: 0.25, swing: 0.8 };
const natural: number = Math.sqrt(0.25 * 9.80665 * GAIT_BODY.hipHeight);

function point(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}
function knot(second: number, x: number, z: number, heading: number = 0): IGaitKnot {
  return { second, position: point(x, z), heading };
}
function pursue(place: readonly IGaitKnot[], seconds: number, facing?: (second: number) => number): ReturnType<typeof planPursuit> {
  return planPursuit({ entry: standGait(), body: GAIT_BODY, gait: NORMAL, place, seconds, ...(facing && { facing }) });
}
function plan(place: readonly IGaitKnot[], seconds: number, facing?: (second: number) => number): IGaitPlan {
  const result = pursue(place, seconds, facing);
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}

test("a straight walk meets a place that leaves at the time of the closed form", () => {
  // The gap closes at the difference of both speeds, and across it at the root
  // of v^2 t^2 = g^2 + u^2 t^2.
  const away = meetPath({ path: [knot(0, 0, 2), knot(20, 0, 22)], from: point(0, 0), start: 1, end: 20, speed: 1.5 });
  assert.ok(nclose(away.second, 1 + 3 / 0.5, 1e-12));
  const across = meetPath({ path: [knot(0, 0, 2), knot(20, 20, 2)], from: point(0, 0), start: 0, end: 20, speed: 1.5 });
  assert.ok(nclose(across.second, 2 / Math.sqrt(1.25), 1e-12));
  assert.equal(across.speed, 1.5);
  // A place that comes nearer, and one that has stopped.
  const toward = meetPath({ path: [knot(0, 0, 5), knot(5, 0, 0)], from: point(0, 0), start: 0, end: 9, speed: 1.5 });
  assert.ok(nclose(toward.second, 2, 1e-12));
  const stopped = meetPath({ path: [knot(0, 0, 0), knot(2, 0, 3)], from: point(0, 0), start: 1, end: 9, speed: 1.5 });
  assert.ok(nclose(stopped.second, 3, 1e-12));
});

test("a place out of reach at the usual speed asks for the least speed that meets it", () => {
  const path = [knot(0, 0, 1), knot(10, 0, 16)];
  const met = meetPath({ path, from: point(0, 0), start: 0, end: 10, speed: 1.5 });
  assert.ok(nclose(met.speed, 1.6, 1e-12));
  assert.ok(nclose(met.second, 10, 1e-12));
  // Passing by: |(-6 + 2 t, 3)| / t is least at t = 45 / 12.
  const passing = meetPath({ path: [knot(0, -6, 3), knot(10, 14, 3)], from: point(0, 0), start: 0, end: 10, speed: 0.5 });
  assert.ok(nclose(passing.second, 3.75, 1e-12));
  assert.ok(nclose(passing.speed, Math.hypot(1.5, 3) / 3.75, 1e-12));
});

test("a place at rest is reached as a walk of whole steps reaches it", () => {
  const distance: number = 6 * resolveStepLength(natural, GAIT_BODY.hipHeight, 1);
  const pursuit = plan([knot(0, 0, distance)], 9);
  const walk = planWalk({ entry: standGait(), body: GAIT_BODY, gait: NORMAL, legs: [{ to: point(0, distance) }] });
  assert.ok(walk.success);
  assert.equal(pursuit.events.length, walk.value.events.length);
  walk.value.contacts.forEach((contact, k: number) => {
    assert.ok(vclose(pursuit.contacts[k]!.place!.position, contact.place!.position, 1e-9), `contact ${k}`);
    assert.ok(nclose(pursuit.contacts[k]!.start, contact.start, 1e-9));
  });
});

test("a follower keeps the leader's path, late by the reaction and behind by the gap", () => {
  const leader = [knot(0, 0, 1.5), knot(8, 0, 1.5 + 8 * 1.3)];
  const place = offsetPath(leader, { x: 0, y: 0, z: -1.5 }, 0.4);
  const walk = plan(place, 11);
  const step: number = resolveStepLength(1.3, GAIT_BODY.hipHeight, 1);
  const guide = prepareGuide(walk.guide);
  for (let second = 2; second < 8; second += 0.25) {
    const kept: number = 1.3 * (second - 0.4) + GAIT_BODY.root.z;
    assert.ok(nclose(guide(second).position.z, kept, step / 4), `${second}: ${guide(second).position.z - kept}`);
  }
  const seconds = walk.events.map((event) => event.second);
  assert.ok(nclose(seconds[8]! - seconds[7]!, step / 1.3, 1e-9));
  assert.ok(vclose(walk.end.position, { x: 0, y: 0.95, z: 8 * 1.3 - 0.05 }, 1e-9));
});

test("a follower limps, turns its feet out and varies its steps about the place that it keeps", () => {
  const place = [knot(0, 0, 0), knot(10, 0, 13)];
  const step: number = resolveStepLength(1.3, GAIT_BODY.hipHeight, 1);
  function follow(gait: Partial<IGaitManner>, draw?: (index: number) => number): { landings: number[]; walk: IGaitPlan } {
    const result = planPursuit({ entry: standGait(), body: GAIT_BODY, gait: { ...NORMAL, ...gait }, place, seconds: 13, ...(draw && { draw }) });
    assert.ok(result.success);
    // From the tenth step on the body has caught up with the place, which still moves at the sixteenth.
    return { walk: result.value, landings: result.value.events.map((event) => event.second).slice(9, 16) };
  }
  const limped = follow({ limp: { side: "left", share: 0.2 }, toeOut: 20 });
  assert.ok(limped.landings.at(-1)! < 10);
  const landed = limped.walk.contacts.filter((one) => one.start > 0).slice(9, 16);
  for (let k = 1; k < landed.length; ++k) {
    // The step that the left foot swings stands on the right one, and lasts longer.
    assert.ok(nclose(limped.landings[k]! - limped.landings[k - 1]!, step / 1.3 * (landed[k]!.effector === "leftFoot" ? 1.2 : 0.8), 1e-9));
    assert.ok(nclose(soleHeading(landed[k]!.place!), landed[k]!.effector === "leftFoot" ? 20 : -20, 1e-9));
  }
  const last = limped.walk.contacts.at(-1)!;
  assert.ok(nclose(Math.abs(soleHeading(last.place!)), GAIT_BODY.toeOut, 1e-9) && nclose(limped.walk.end.heading, 0, 1e-9));
  // Landings that stray to either side by a step's deviation over the root of two part by the root of two times it.
  const { landings } = follow({ scatter: { length: 0, width: 0, period: 0.1 } }, (k) => k % 2 ? 1 : -1);
  for (let k = 1; k < landings.length; ++k)
    assert.ok(nclose(Math.abs((landings[k]! - landings[k - 1]!) / (step / 1.3) - 1), 0.1 * Math.SQRT2, 1e-9));
});

test("a pause of the leader leaves no foot in the air", () => {
  const place = [knot(1, 0, 0), knot(3, 0, 2.5), knot(9, 0, 2.5), knot(12, 0, 6)];
  const walk = plan(place, 14);
  // No swing outlasts the one of the usual speed, at which the pause is caught.
  const longest: number = 0.8 * resolveStepLength(natural, GAIT_BODY.hipHeight, 1) / natural;
  for (const contact of walk.contacts.filter((one) => one.start > 0)) {
    const own = walk.contacts.filter((one) => one.effector === contact.effector && one.end <= contact.start);
    const swing: number = contact.start - Math.max(...own.map((one) => one.end));
    assert.ok(swing > 0 && swing <= longest + 1e-9, `${contact.effector} ${contact.start}: ${swing}`);
  }
  assert.ok(walk.contacts.filter((one) => one.start <= 6 && 6 <= one.end).length === 2);
});

test("a place that moves across the facing is kept with a leading and a closing foot", () => {
  const place = [knot(0.5, 0, 0), knot(4.5, 2, 0), knot(5, 2, 0), knot(9, 0, 0)];
  const walk = plan(place, 11, () => 0);
  let left: number = GAIT_BODY.spacing / 2, right: number = -GAIT_BODY.spacing / 2;
  const landed = walk.contacts.filter((one) => one.start > 0);
  for (const { effector, place: at } of landed) {
    if (effector === "leftFoot") left = at!.position.x;
    else right = at!.position.x;
    assert.ok(left - right >= GAIT_BODY.spacing - 1e-9, `${left} ${right}`);
    assert.ok(left - right <= 2 * GAIT_BODY.hipHeight * Math.sin(Math.PI / 9) + 1e-9);
  }
  assert.equal(landed[0]!.effector, "leftFoot");
  assert.ok(nclose(walk.end.heading, 0, 1e-9));
  assert.ok(vclose(walk.end.position, standGait().root.position, 1e-9));
});

test("a place that moves too fast or too late is refused with the missing time", () => {
  const runner = pursue([knot(0, 0, 0), knot(4, 0, 16)], 10);
  assert.ok(!runner.success);
  const distant = pursue([knot(0, 0, 6)], 3);
  assert.ok(!distant.success);
  const missing: number = Number(/needs ([\d.]+) more/.exec(distant.errors[0]!.reason)![1]);
  assert.ok(missing > 0);
  // Control: the usual speed reaches it when the time allows.
  plan([knot(0, 0, 6)], 6);
});

test("a body already at a resting place takes no step", () => {
  const walk = plan([knot(0, 0, 0)], 3);
  assert.equal(walk.events.length, 0);
  assert.equal(walk.contacts.length, 2);
});
