import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { GAIT_BODY } from "../test/human-gait/GAIT_BODY";
import { standGait } from "../test/human-gait/standGait";
import type { IGaitManner } from "./IGaitManner";
import type { IGaitPlan } from "./IGaitPlan";
import { planWalk } from "./planWalk";
import { prepareGuide } from "./prepareGuide";

type Extra = Partial<Parameters<typeof planWalk>[0]>;

const NORMAL: IGaitManner = { froude: 0.25, swing: 0.8 };
const natural: number = Math.sqrt(0.25 * 9.80665 * GAIT_BODY.hipHeight);

function point(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}
function plan(distance: number, gait: IGaitManner = NORMAL, extra: Extra = {}): IGaitPlan {
  const result = planWalk({ entry: standGait(), body: GAIT_BODY, legs: [{ to: point(0, distance) }], gait, ...extra });
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}
function landings(walk: IGaitPlan): number[] {
  return walk.events.map((event) => event.second);
}
function periods(walk: IGaitPlan): number[] {
  const seconds: number[] = landings(walk);
  return seconds.slice(1).map((second: number, k: number): number => second - seconds[k]!);
}

test("a walk runs at its Froude number between two rests", () => {
  const walk = plan(12);
  const guide = prepareGuide(walk.guide);
  // The middle of a long walk keeps the speed over whole strides.
  const [from, to] = [landings(walk)[4]!, landings(walk)[12]!];
  const speed: number = (guide(to).position.z - guide(from).position.z) / (to - from);
  assert.ok(nclose(speed, natural, 1e-3 * natural), `${speed}`);
  // About 120 steps a minute at 1.5 m/s, by the walk's contract.
  assert.ok(nclose(60 / periods(walk)[5]!, 120, 6));
  assert.ok(vclose(guide(0).position, standGait().root.position, 1e-12));
  assert.ok(vclose(guide(walk.seconds).position, standGait(point(0, 12)).root.position, 1e-9));
  assert.ok(vclose(walk.end.position, guide(walk.seconds).position, 1e-12));
  // Starting and stopping cost time beyond the distance over the speed.
  assert.ok(walk.seconds > 12 / natural + 0.2);
  assert.ok(walk.seconds < 12 / natural + 1.5);
});

test("the root sways toward the bearing foot and never past it", () => {
  const walk = plan(12);
  for (const contact of walk.contacts.slice(6, 14)) {
    const middle: number = (contact.start + contact.end) / 2;
    const sway: number = prepareGuide(walk.guide)(middle).position.x;
    const foot: number = contact.place!.position.x;
    assert.ok(sway * foot > 0 && Math.abs(sway) < Math.abs(foot), contact.effector);
  }
});

test("one foot at least bears throughout a walk, and a run flies", () => {
  function airborne(walk: IGaitPlan): number {
    let count: number = 0;
    for (let k = 0; k < 2000; ++k) {
      const second: number = walk.seconds * (k + 0.5) / 2000;
      if (!walk.contacts.some((contact) => contact.start <= second && second <= contact.end)) ++count;
    }
    return count;
  }
  assert.equal(airborne(plan(6)), 0);
  assert.ok(airborne(plan(12, { froude: 1, swing: 1.4 })) > 100);
});

test("a limp shortens the steps on the spared leg only", () => {
  const even = periods(plan(9)), limped = periods(plan(9, { ...NORMAL, limp: { side: "left", share: 0.15 } }));
  // The right foot leads, so the first period swings the left one.
  even.forEach((period: number, k: number) =>
    assert.ok(nclose(limped[k]! / period, k % 2 ? 0.85 : 1.15, 1e-9), `step ${k}`));
});

test("the steps of a free walk vary about their mean and those of a called one do not", () => {
  const draw = (step: number): number => [1, -2, 0.5, 30][step % 4]!;
  const varied = periods(plan(9, NORMAL, { draw }));
  const even = periods(plan(9))[0]!;
  assert.ok(varied.some((period) => Math.abs(period / even - 1) > 0.005));
  assert.ok(varied.every((period) => Math.abs(period / even - 1) <= 0.4));
  assert.ok(periods(plan(9, { ...NORMAL, called: true }, { draw })).every((period) => nclose(period, even, 1e-12)));
  // Twice the unevenness doubles an offset below the stretch bound.
  const small = (step: number): number => step % 2 ? 1 : -1;
  const once = periods(plan(9, NORMAL, { draw: small }))[0]! / even - 1;
  const twice = periods(plan(9, { ...NORMAL, unevenness: 2 }, { draw: small }))[0]! / even - 1;
  assert.ok(nclose(twice, 2 * once, 1e-9));
});

test("a scattered period takes the place of the walk's own variation", () => {
  const draw = (step: number): number => step % 2 ? 1 : -1;
  const scattered: IGaitManner = { ...NORMAL, unevenness: 4, scatter: { length: 0, width: 0, period: 0.12 } };
  const [first, second, third] = periods(plan(9, scattered, { draw }));
  assert.ok(nclose(first! / second!, Math.exp(2 * Math.sqrt(Math.log(1 + 0.12 ** 2))), 1e-9) && nclose(third! / first!, 1, 1e-9));
  const even = periods(plan(9));
  assert.ok(periods(plan(9, { ...scattered, called: true }, { draw })).every((period, k) => nclose(period, even[k]!, 1e-12)));
});

test("a manner multiplies the speed as its contract says", () => {
  function speed(gait: IGaitManner): number {
    return 0.62 / periods(plan(6.2, gait))[4]!;
  }
  const base = plan(6.2);
  const count: number = base.events.length;
  assert.ok(count > 5);
  const brisk = plan(6.2, { ...NORMAL, manner: { pace: 1.2 } });
  const sudden = plan(6.2, { ...NORMAL, manner: { effort: { time: 0.5 } } });
  function level(walk: IGaitPlan): number {
    return 6.2 / (walk.events.length - 1) / periods(walk)[1]!;
  }
  assert.ok(speed(NORMAL) > 0);
  assert.ok(nclose(level(brisk) / level(base), 1.2, 1e-9));
  assert.ok(nclose(level(sudden) / level(base), 1 / 0.85, 1e-9));
});

test("a duration sets the speed, and one too short names the missing seconds", () => {
  const usual: number = plan(6).seconds;
  for (const seconds of [usual * 1.4, usual, usual * 0.85])
    assert.ok(nclose(plan(6, NORMAL, { seconds }).seconds, seconds, 1e-12));
  // The last weight shift ends with the duration: nothing is left standing.
  const slow = plan(6, NORMAL, { seconds: 8 });
  assert.ok(8 - landings(slow).at(-1)! < 1);
  const short = planWalk({ entry: standGait(), body: GAIT_BODY, legs: [{ to: point(0, 6) }], gait: NORMAL, seconds: 2 });
  assert.ok(!short.success);
  const least: number = Number(/at least ([\d.]+) seconds/.exec(short.errors[0]!.expected)![1]);
  assert.ok(least > 2);
  plan(6, NORMAL, { seconds: least + 1e-6 });
  assert.ok(!planWalk({ entry: standGait(), body: GAIT_BODY, legs: [{ to: point(0, 6) }], gait: NORMAL, seconds: least - 1e-6 }).success);
});

test("explicit steps own every time and place whatever the style says", () => {
  const steps = { lead: "left" as const, length: 0.6, period: 0.5, swing: 0.7, lift: 0.05 };
  const style: IGaitManner = { froude: 0.1, swing: 0.5, width: 0.3, unevenness: 4, limp: { side: "left", share: 0.2 } };
  const walk = plan(2, style, { steps, draw: () => 1 });
  // Four advances of 0.5 m and the closing step, one period each.
  assert.ok(nclose(walk.seconds, 2.5, 1e-12));
  landings(walk).forEach((second: number, k: number) => assert.ok(nclose(second, 0.5 * (k + 1), 1e-12)));
  const swings = walk.contacts.filter((contact) => contact.start > 0);
  swings.forEach((contact, k: number) => {
    assert.equal(contact.effector, k % 2 ? "rightFoot" : "leftFoot");
    assert.ok(nclose(contact.place!.position.z, Math.min(2, 0.5 * (k + 1)), 1e-12));
    assert.ok(nclose(Math.abs(contact.place!.position.x), GAIT_BODY.spacing / 2, 1e-12));
  });
  assert.ok(nclose(walk.contacts.find((contact) => contact.effector === "leftFoot")!.end, 0.15, 1e-12));
});

test("the landings of a walk to a beat fall on it", () => {
  const walk = plan(5, NORMAL, { beat: { period: 0.6, second: 0.25 } });
  for (const second of landings(walk)) {
    const beats: number = (second - 0.25) / 0.6;
    assert.ok(nclose(beats, Math.round(beats), 1e-9));
  }
  assert.ok(periods(walk).every((period) => nclose(period, 0.6, 1e-12)));
});

test("a rest over the entered soles needs no plan", () => {
  const still = plan(0);
  assert.equal(still.seconds, 0);
  const held = plan(0, NORMAL, { seconds: 2 });
  assert.equal(held.contacts.length, 2);
  assert.ok(vclose(prepareGuide(held.guide)(1).position, standGait().root.position, 1e-12));
});

test("the first weight shift keeps its pressure on the soles", () => {
  // During the first double support the root obeys x'' = w^2 (x - z), so its
  // acceleration at rest is the pressure's offset times w^2.
  const frequency: number = Math.sqrt(9.80665 / GAIT_BODY.centreHeight);
  for (const gait of [NORMAL, { ...NORMAL, froude: 0.08 }]) {
    const guide = prepareGuide(plan(5, gait).guide);
    const h: number = 1e-3;
    const offset = (axis: "x" | "z", t: number): number =>
      (guide(t + h).position[axis] - 2 * guide(t).position[axis] + guide(t - h).position[axis]) /
        h ** 2 / frequency ** 2 - (guide(t).position[axis] - standGait().root.position[axis]);
    assert.ok(Math.abs(offset("z", 0.02)) <= GAIT_BODY.soleLength / 2 * 1.02, `${offset("z", 0.02)}`);
    assert.ok(Math.abs(offset("x", 0.02)) <= (GAIT_BODY.spacing + GAIT_BODY.soleBreadth) / 2 * 1.02);
  }
});
