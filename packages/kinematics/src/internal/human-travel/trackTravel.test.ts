import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISupportTrack } from "../human-support/ISupportTrack";
import { WALKER } from "../test/human-travel/WALKER";
import { standWalker } from "../test/human-travel/standWalker";
import type { ITravelPlan } from "./ITravelPlan";
import type { ITravelRequest } from "./ITravelRequest";
import { planTravel } from "./planTravel";
import { trackTravel } from "./trackTravel";

const ROOT: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };

function plan(z: number, route: Partial<ITravelRequest["part"]["props"]> = {}): ITravelPlan {
  const planned = planTravel({ stance: standWalker(), part: { type: "travel", props: { start: "start", end: "end", arrivalFacing: "path",
    target: { type: "world", transform: { ...ROOT, position: { x: 0, y: 0, z } } }, ...route } } });
  assert.ok(planned.success, planned.success ? "" : planned.errors[0]!.reason);
  return planned.value;
}
/** Track a plan in an action that starts at 10 s, with the route a while after it and a rest behind it. */
function track(travel: ITravelPlan, offset: number, after: number, root: IAutoMovieRigidTransform = ROOT,
  bones: IAutoMovieResolvedBones = WALKER.resolve!({ skeleton: "walker", root: null, joints: [] })): ISupportTrack {
  const end: number = 10 + offset + travel.seconds + after;
  const row: Reader.IAction = {
    action: "walk", performer: "a", program: "route", occurrence: { root: "walk", path: [], iterations: [] },
    role: null, overlay: null, entry: 10, interval: { start: 10, end }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, instants: [], events: [], decisive: null,
  };
  const tracked = trackTravel(travel, { row, rig: WALKER, root, joints: [], end, bones }, offset);
  assert.ok(tracked.success, tracked.success ? "" : tracked.errors[0]!.reason);
  return tracked.value;
}

test("a sole that bears keeps its point at every read, in any order", () => {
  const travel = plan(3);
  const { at, contacts, footfalls } = track(travel, 1, 1);
  for (const { part, start, end, socket } of [...contacts].reverse()) {
    assert.ok(typeof socket === "object" && socket.type === "point");
    const leg = part === "leftFoot" ? "leftLeg" : "rightLeg";
    const points: IAutoMovieVector3[] = [1, 0, 0.8, 0.3].map((share) => {
      const goal = at(start + (end - start) * share, share === 1).limbs[leg]!;
      assert.equal(goal.reach, "exact");
      return Rigid.preparePoint({ position: goal.point, rotation: goal.rotation! })(socket.point);
    });
    for (const point of points) assert.ok(vclose(point, points[0]!, 1e-9) && nclose(point.y, 0, 1e-9));
  }
  assert.deepEqual(footfalls.map(({ filmSecond }) => filmSecond), travel.footfalls.map(({ time }) => 10 + (1 + time)));
});

test("the body stands before its route opens and after it has arrived", () => {
  const travel = plan(2);
  const { at, contacts, airborne } = track(travel, 1, 1);
  for (const [second, z] of [[10, 0], [10.6, 0], [11 + travel.seconds, 2], [11.9 + travel.seconds, 2]] as const) {
    const { root, limbs } = at(second, false);
    assert.ok(vclose(root.position, { x: 0, y: 0, z }, 1e-9), `${root.position.z} at ${second}`);
    assert.ok(limbs.leftLeg!.planted && limbs.rightLeg!.planted);
  }
  assert.deepEqual(airborne, []);
  // At every second some foot bears.
  for (let second: number = 10; second < 12 + travel.seconds; second += 0.05)
    assert.ok(contacts.some(({ start, end }) => start <= second && second <= end));
});

test("a body that stands off its plan leaves its own soles and loses the difference on the way", () => {
  const travel = plan(3);
  const root: IAutoMovieRigidTransform = { ...ROOT, position: { x: 0.02, y: 0, z: -0.03 } };
  const { at } = track(travel, 0, 0.5, root);
  const opened = at(10, false);
  assert.ok(vclose(opened.root.position, root.position, 1e-9));
  // The ankles are 10 cm over the soles.
  assert.ok(vclose(opened.limbs.leftLeg!.point, { x: 0.12, y: 0.1, z: -0.03 }, 1e-9));
  assert.ok(vclose(at(10 + travel.seconds, false).root.position, { x: 0, y: 0, z: 3 }, 1e-9));
});

test("the arms swing against the legs and rest where the walk does", () => {
  const { at } = track(plan(4), 0, 1);
  function shoulder(second: number, side: "left" | "right"): number {
    return at(second, false).joints.find(({ bone }) => bone === `${side}UpperArm`)?.flexion ?? 0;
  }
  let most: number = 0;
  for (let second: number = 10; second < 13; second += 0.05) {
    const left: number = shoulder(second, "left"), { leftLeg, rightLeg } = at(second, false).limbs;
    assert.ok(nclose(left, -shoulder(second, "right"), 1e-9));
    assert.ok(left * (rightLeg!.point.z - leftLeg!.point.z) >= 0);
    most = Math.max(most, Math.abs(left));
  }
  // The swing's amplitude is 15 degrees by the gait's contract.
  assert.ok(most > 10 && most <= 15 + 1e-9, `${most}`);
  assert.equal(shoulder(10, "left"), 0);
});

test("the arms stay as entered while a narrow gap needs them still", () => {
  // The gap lies from 1.8 m to 2.2 m, and the turn for it is whole 0.3 m before and behind.
  const turned = { centre: { x: 0, y: 0, z: 2 }, way: { x: 0, y: 0, z: 1 }, before: 0.2, after: 0.2, turning: 0.3 };
  const { at } = track({ ...plan(4), stills: { turned, root: { x: 0, y: 0, z: 0 } } }, 0, 1);
  let still: number = 0, swung: number = 0;
  for (let second: number = 10; second < 13; second += 0.02) {
    const { root: { position: { z } }, joints } = at(second, false);
    const flexion: number = Math.abs(joints.find(({ bone }) => bone === "leftUpperArm")?.flexion ?? 0);
    if (z > 1.51 && z < 2.49) still = Math.max(still, flexion);
    else swung = Math.max(swung, flexion);
  }
  assert.equal(still, 0);
  assert.ok(swung > 10);
});

test("a run's flights are the seconds in which no foot bears", () => {
  const travel = plan(6, { pace: { froude: 1.3, duty: 0.35 } });
  const { airborne = [], contacts } = track(travel, 0, 0.5);
  assert.ok(airborne.length > 2);
  for (const { start, end } of airborne) {
    const middle: number = (start + end) / 2;
    assert.ok(end > start && !contacts.some((contact) => contact.start <= middle && middle <= contact.end));
  }
});

test("a raised heel turns each stance into a pivot about the ball", () => {
  const travel = plan(3, { gait: { heels: 20 } });
  const { at, contacts } = track(travel, 0, 0.5);
  assert.ok(contacts.every(({ kind, socket }) => kind === "pivot" && socket === "ball"));
  const { leave, time } = travel.footfalls[2]!;
  const { limbs } = at(10 + (leave + time) / 2, false);
  for (const leg of [limbs.leftLeg!, limbs.rightLeg!]) {
    const pitch: number = Math.asin(-Q.rotateVector(leg.rotation!, { x: 0, y: 0, z: 1 }).y) / Q.DEG2RAD;
    assert.ok(pitch >= 20 - 1e-6, `${pitch}`);
  }
});

test("a sole meets the floor at the stated pitch, on the heel, flat or on the ball", () => {
  for (const landing of [20, 0, -12]) {
    const travel = plan(3, { gait: { landing } });
    const { at } = track(travel, 0, 0.5);
    const { side, time } = travel.footfalls[2]!;
    const { rotation } = at(10 + time, false).limbs[side === "left" ? "leftLeg" : "rightLeg"]!;
    assert.ok(nclose(Math.asin(Q.rotateVector(rotation!, { x: 0, y: 0, z: 1 }).y) / Q.DEG2RAD, landing, 1e-6));
  }
});

test("a stiff leg is straight halfway through its swing and its foot goes round outside", () => {
  const travel = plan(3, { gait: { stiff: "left" } }), usual = plan(3);
  const { at } = track(travel, 0, 0.5), folded = track(usual, 0, 0.5);
  for (const { side, leave, time } of travel.footfalls) {
    const middle: number = 10 + (leave + time) / 2, leg = side === "left" ? "leftLeg" : "rightLeg";
    const pose = at(middle, false), { point } = pose.limbs[leg]!;
    // The hips are 0.9 m over the root and 0.1 m to either side, and the leg is 0.8 m long.
    const far: number = V.distance(point, V.add(pose.root.position, { x: side === "left" ? 0.1 : -0.1, y: 0.9, z: 0 }));
    const bow: number = point.x - folded.at(middle, false).limbs[leg]!.point.x;
    if (side === "right") assert.equal(bow, 0);
    else assert.ok(nclose(far, 0.8, 1e-9) && bow > 0.05 && bow < 0.35, `${far} ${bow}`);
  }
});

test("the back alone lists toward the bearing leg, wholly at the middle of its stance", () => {
  const travel = plan(3, { gait: { list: { left: 8, right: -3 } } });
  const bones = [...WALKER.resolve!({ skeleton: "walker", root: null, joints: [] })];
  bones[Index.spine] = bones[Index.hips]!;
  const { at } = track(travel, 0, 0.5, ROOT, bones), upright = track(plan(3), 0, 0.5).at;
  for (const { side, leave, time } of travel.footfalls.slice(1, -1)) {
    const second: number = 10 + (leave + time) / 2, pose = at(second, false);
    // The trunk goes left by 8 degrees over the left leg, and left again away from the right one.
    assert.ok(nclose(pose.joints.find(({ bone }) => bone === "spine")!.abduction!, side === "right" ? -8 : -3, 1e-9));
    assert.deepEqual([pose.root, pose.limbs], [upright(second, false).root, upright(second, false).limbs]);
  }
  assert.ok(!at(10, false).joints.some(({ bone }) => bone === "spine"));
});

test("a rig without soles is refused before any second is read", () => {
  const travel = plan(1);
  const row: Reader.IAction = {
    action: "walk", performer: "a", program: "route", occurrence: { root: "walk", path: [], iterations: [] },
    role: null, overlay: null, entry: 0, interval: { start: 0, end: 5 }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, instants: [], events: [], decisive: null,
  };
  assert.ok(!trackTravel(travel, { row, rig: { ...WALKER, sites: new Map() }, root: ROOT, joints: [], end: 5,
    bones: WALKER.resolve!({ skeleton: "walker", root: null, joints: [] }) }, 0).success);
});
