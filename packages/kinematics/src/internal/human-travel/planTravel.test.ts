import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometrySpace as Space,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { GAIT_BODY } from "../test/human-gait/GAIT_BODY";
import { standGait } from "../test/human-gait/standGait";
import { standWalker } from "../test/human-travel/standWalker";
import type { ITravelPlan } from "./ITravelPlan";
import type { ITravelRequest } from "./ITravelRequest";
import { planTravel } from "./planTravel";

type Route = ITravelRequest["part"]["props"];

const STEPS: Route["steps"] = { lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.04 };

function point(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}
function world(x: number, z: number): Extract<Route["target"], { type: "world" }> {
  return { type: "world", transform: { position: point(x, z), rotation: Q.identity() } };
}
function request(route: Partial<Route>, rest: Partial<ITravelRequest> = {}): ITravelRequest {
  return { stance: standWalker(), ...rest,
    part: { type: "travel", props: { start: "start", end: "end", target: world(0, 2), arrivalFacing: "path", ...route } } };
}
function plan(route: Partial<Route>, rest?: Partial<ITravelRequest>): ITravelPlan {
  const planned = planTravel(request(route, rest));
  assert.ok(planned.success, planned.success ? "" : planned.errors[0]!.reason);
  return planned.value;
}
function refused(route: Partial<Route>, rest?: Partial<ITravelRequest>): { kind: string; segments: readonly (string | number)[]; expected: string } {
  const planned = planTravel(request(route, rest));
  assert.ok(!planned.success);
  return planned.errors[0]!;
}

test("explicit steps land on their own clock and close beside the last one", () => {
  const { seconds, footfalls, exit } = plan({ target: world(0, 0.6), steps: STEPS });
  assert.ok(nclose(seconds, 1.5, 1e-12));
  assert.deepEqual(footfalls.map(({ side }) => side), ["left", "right", "left"]);
  for (const [k, { leave, time, side, point: at }] of footfalls.entries()) {
    assert.ok(nclose(leave, [0.1, 0.6, 1.1][k]!, 1e-12) && nclose(time, [0.5, 1, 1.5][k]!, 1e-12));
    assert.ok(vclose(at, point(side === "left" ? 0.1 : -0.1, [0.3, 0.6, 0.6][k]!), 1e-12));
  }
  assert.ok(vclose(exit.position, point(0, 0.6), 1e-12));
});

test("a route without a pace fills its window, and one too short names the missing seconds", () => {
  for (const seconds of [2.5, 4]) assert.equal(plan({}, { seconds }).seconds, seconds);
  const { kind, expected } = refused({}, { seconds: 0.4 });
  assert.equal(kind, "timing");
  const least: number = Number(/at least ([\d.]+) seconds/.exec(expected)![1]);
  assert.ok(least > 0.4);
  plan({}, { seconds: least + 1e-6 });
});

test("a route with a pace keeps its speed and stands once it has arrived", () => {
  const pace = { speed: 1, hipHeight: 0.9 };
  const free = plan({ pace }), held = plan({ pace }, { seconds: 10 });
  assert.equal(held.seconds, 10);
  assert.deepEqual(held.footfalls, free.footfalls);
  assert.equal(refused({ pace }, { seconds: free.seconds - 0.1 }).kind, "timing");
  // Where the pace is only the fastest that a medium allows, the walk fills the window.
  assert.ok(plan({ pace }, { seconds: 10, fastest: true }).footfalls.at(-1)!.time > free.seconds + 1);
});

test("a run takes both feet off the floor and a walk never does", () => {
  function flights({ footfalls }: ITravelPlan): number {
    return footfalls.slice(1).filter(({ leave }, k) => leave < footfalls[k]!.time).length;
  }
  assert.equal(flights(plan({ target: world(0, 6) })), 0);
  assert.ok(flights(plan({ target: world(0, 6), pace: { froude: 1.3, duty: 0.35 } })) > 2);
});

test("the root, not the middle of the soles, rests at the target in the heading that it arrives with", () => {
  // This body's root is 5 cm behind its soles.
  const { feet, legs, soles } = standWalker();
  const stance: ITravelRequest["stance"] = { body: GAIT_BODY, entry: standGait(), feet, legs, soles };
  const target: IAutoMovieVector3 = { ...point(1, 2), y: GAIT_BODY.root.y };
  for (const yaw of [0, 90, 200]) {
    const { exit } = plan({ target: { type: "world", transform: { position: target, rotation: Q.identity() } },
      arrivalFacing: { type: "yaw", yaw } }, { stance });
    assert.ok(vclose(exit.position, target, 1e-9));
    assert.ok(vclose(Q.rotateVector(exit.rotation, { x: 0, y: 0, z: 1 }), V.fromHeading(yaw), 1e-9));
  }
  // Who turns on the spot stays over the same soles.
  const turned = plan({ target: { type: "root" }, arrivalFacing: { type: "yaw", yaw: 90 } }, { stance });
  const soled: IAutoMovieVector3[] = (["left", "right"] as const).map((side) =>
    turned.footfalls.filter((footfall) => footfall.side === side).at(-1)!.point);
  assert.ok(vclose(V.mean(soled), point(0, 0), 1e-9));
});

test("a route goes through its places and stands on one of them at its second", () => {
  const through = plan({ target: world(2, 2), via: [world(0, 2)] });
  assert.ok(through.footfalls.some(({ point: at }) => Math.abs(at.x) < 0.2 && at.z > 1.8));
  assert.ok(vclose(through.exit.position, point(2, 2), 1e-9));

  const stopped = plan({ target: world(2, 2), pass: { time: "stop", target: world(0, 2) } }, { seconds: 8, passes: 4 });
  assert.deepEqual(stopped.plans.map(({ start }) => start), [0, 4]);
  assert.ok(vclose(stopped.plans[0]!.plan.end.position, point(0, 2), 1e-9));
  assert.equal(stopped.seconds, 8);
  assert.deepEqual(refused({ pass: { time: "stop", target: world(0, 1) } }, { seconds: 8, passes: 9 }).segments, ["props", "pass"]);
});

test("a body that faces one way steps sideways and never crosses its feet", () => {
  for (const sign of [-1, 1]) {
    const { footfalls, exit } = plan({ target: world(1.25 * sign, 0), facing: "entry", arrivalFacing: "entry" });
    const last: Record<"left" | "right", number> = { left: 0.1, right: -0.1 };
    assert.equal(footfalls[0]!.side, sign > 0 ? "left" : "right");
    for (const { side, point: at } of footfalls) {
      last[side] = at.x;
      assert.ok(last.left > last.right);
    }
    assert.ok(vclose(Q.rotateVector(exit.rotation, { x: 0, y: 0, z: 1 }), point(0, 1), 1e-9));
  }
});

test("a blocked way ends at its last clear place and says what blocks it", () => {
  const within: Route["within"] = {
    area: { outer: Space.footprintRing([point(-4, -2), point(4, -2), point(4, 8), point(-4, 8)]), holes: [] },
    obstacles: [{ footprint: [point(-1, 2), point(1, 2), point(1, 4), point(-1, 4)] }], clearance: 0.5,
  };
  const round = plan({ target: world(0, 6), within });
  assert.equal(round.refusal, undefined);
  assert.ok(vclose(round.exit.position, point(0, 6), 1e-9));
  assert.ok(round.footfalls.some(({ point: at }) => Math.abs(at.x) > 1.3));

  const { refusal, exit, seconds } = plan({ target: world(0, 3), within }, { seconds: 3 });
  assert.ok(refusal);
  // The clearance keeps the body half a metre before the solid's near side.
  assert.ok(nclose(refusal.witness.z, 2, 1e-3) && nclose(exit.position.z, 1.5, 1e-3));
  assert.ok(seconds > 0 && seconds < 3);
});

test("a kept distance to a moving target is held at its end", () => {
  const path = [{ second: 0, position: point(0, 1.5), heading: 0 }, { second: 4, position: point(0, 5.5), heading: 0 }];
  const target: IAutoMovieRigidTransform = { position: point(0, 1.5), rotation: Q.identity() };
  const { exit, seconds } = plan({ target: { kind: "person", subject: "b", region: "sternum" }, track: "pace",
    arrivalFacing: undefined, gap: { distance: 1.5, from: "behind" } }, { seconds: 7, resolved: { target, path } });
  assert.equal(seconds, 7);
  assert.ok(vclose(exit.position, point(0, 4), 1e-9));
});

test("a target without a place and a style beside explicit steps are named", () => {
  assert.deepEqual(refused({ target: { kind: "person", subject: "b", region: "sternum" } }).segments, ["props", "target"]);
  assert.deepEqual(refused({ steps: STEPS, stride: 1 }).segments, ["props", "stride"]);
  assert.deepEqual(refused({ steps: STEPS, gait: { swing: 0.7 } }).segments, ["props", "gait"]);
  assert.deepEqual(refused({ steps: STEPS, gait: { drift: { across: 0.1, strides: 3 } } }).segments, ["props", "gait"]);
});

test("a stiff leg alone swings low, and every sole lands at the stated pitch", () => {
  const { plans } = plan({ gait: { stiff: "left", limp: { side: "right", share: 0.1 }, lift: 0.05, toeClearance: 0.01, landing: -5 } });
  const { contacts } = plans[0]!.plan;
  for (const { effector, lift, pitch, start } of contacts) {
    assert.equal(lift, effector === "leftFoot" ? 0.01 : undefined);
    assert.equal(pitch, start > 0 ? -5 : undefined);
  }
});

test("a body that wanders keeps the clearance of its way", () => {
  const within: Route["within"] = { clearance: 0.4, area: { holes: [],
    outer: Space.footprintRing([point(-0.45, -2), point(2, -2), point(2, 8), point(-0.45, 8)]) } };
  // The one bow goes to the right, where the wall leaves 5 cm.
  const gait: Route["gait"] = { drift: { across: 1, strides: 8 }, width: 0 };
  function farthest(route: Partial<Route>): number {
    return Math.min(...plan({ target: world(0, 6), gait, ...route }, { wander: () => 0.5 }).footfalls.slice(0, -2).map(({ point: at }) => at.x));
  }
  assert.ok(farthest({}) < -0.2);
  assert.ok(nclose(farthest({ within }), -0.05, 1e-3));
});
