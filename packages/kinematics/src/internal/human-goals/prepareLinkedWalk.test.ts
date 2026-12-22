import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryQuaternion as Q, AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieMotionHumanMeeting as Meeting,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { prepareLinkedWalk } from "./prepareLinkedWalk";

const rotation = Q.identity();
/** Roundoff of a few rigid products on metre-scale coordinates. */
const EXACT: number = 64 * Number.EPSILON;
const flat = (x: number, y: number, z: number): Frame => ({ position: { x, y, z }, rotation });
/** Joints of a body with its arms hanging, metres from its root. */
const JOINTS: Partial<Record<Bone, Vector>> = {
  chest: { x: 0, y: 1.2, z: 0 },
  leftUpperArm: { x: 0.2, y: 1.4, z: 0 }, leftLowerArm: { x: 0.2, y: 1.1, z: 0 }, leftHand: { x: 0.2, y: 0.85, z: 0 },
  rightUpperArm: { x: -0.2, y: 1.4, z: 0 }, rightLowerArm: { x: -0.2, y: 1.1, z: 0 }, rightHand: { x: -0.2, y: 0.85, z: 0 },
};
const rig: IRig = {
  parents: new Map(),
  sites: new Map([
    ["palmLeft", { bone: "leftHand", frame: flat(0, -0.05, 0) }],
    ["palmRight", { bone: "rightHand", frame: flat(0, -0.05, 0) }],
    ["forearmLeft", { bone: "leftLowerArm", frame: flat(0, -0.12, 0.03) }],
    ["wristLeft", { bone: "leftLowerArm", frame: flat(0, -0.24, 0.02) }],
    ["shoulderRight", { bone: "chest", frame: flat(-0.15, 0.25, 0) }],
  ]),
};

function body(id: string, x: number): Reader.ISubject {
  const bones: IAutoMovieResolvedBone[] = [];
  for (const [bone, worldPosition] of Object.entries(JOINTS) as [Bone, Vector][])
    bones[Index[bone]] = { bone, worldPosition, localRotation: rotation, worldRotation: rotation };
  return { id, root: flat(x, 0, 0), bones, motion: null, placement: null, frames: [], clinical: null, polygon: null,
    velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [] };
}

/** Both walk forward at the same pace, the second at the first one's left. */
const X: Readonly<Record<string, number>> = { a: 0, b: 0.6 };
const base: IGoalContext["base"] = (id, { filmSecond }) => {
  const actor = body(id, X[id]!);
  return { ...actor, root: { ...actor.root, position: { ...actor.root.position, z: filmSecond } } };
};
const context = {
  base, actors: new Set(["a", "b"]), rigs: new Map([["a", rig], ["b", rig]]), driven: new Map(),
  declarations: new Map(), props: { declarations: [], sites: new Map() }, terminal: 4,
} satisfies IGoalContext;

function walk(performer: string, link: Omit<Meeting.ILink<string>, "phases" | "start" | "end">): IHumanAction {
  return { parts: [{ type: "meetingLink", props: { start: "walk", end: "release", ...link } }], row: {
    performer, action: "walk", program: "walk", occurrence: { root: "walk", path: [], iterations: [] },
    role: null, overlay: null, entry: 0, interval: { start: 0, end: 4 }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, decisive: null, events: [],
    instants: [["start", 0], ["walk", 1], ["release", 3], ["end", 4]]
      .map(([name, filmSecond]) => ({ name: name as string, filmSecond: filmSecond as number })),
  } };
}

function prepared(...actions: IHumanAction[]) {
  const result = prepareLinkedWalk(context, actions);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function goal(track: IGoalTrack, filmSecond: number): Goal {
  const read = track.at({ filmSecond }, base(track.performer, { filmSecond })!);
  assert.ok(read.success && read.value);
  return read.value;
}

const palm = (side: "left" | "right") => ({ type: "hand", side, surface: "palm" }) as const;
const site = (name: "palmLeft" | "palmRight" | "shoulderRight" | "wristLeft") => ({ type: "site", site: name }) as const;

test("a forearm over a shoulder is pinned to the partner and the hand under it holds the wrist", () => {
  const { arms, pins, contacts, consumed } = prepared(
    walk("a", { role: "lead", partner: "b", holds: [
      { kind: "bear", effector: { type: "forearm", side: "left" }, on: site("shoulderRight") }] }),
    walk("b", { role: "follow", partner: "a", anchor: "walk", holds: [
      { kind: "grip", effector: { type: "hand", side: "right", surface: "grip" }, on: site("wristLeft") }] }),
  );
  assert.equal(consumed.size, 2);
  const [pin] = pins!;
  assert.equal(pins!.length, 1);
  assert.equal(pin!.bone, "leftLowerArm");
  const over = pin!.at({ filmSecond: 2 })!;
  assert.ok(vclose(over.position!, { x: 0.45, y: 1.45, z: 2 }, EXACT));
  assert.equal(over.reach, "exact");
  assert.equal(over.rotation, null);
  assert.deepEqual(over.terms!.on, { performer: "b", bone: "chest" });
  // On the way the place is only passed near.
  assert.equal(pin!.at({ filmSecond: 0.5 })!.reach, "along");
  assert.ok(vclose(pin!.at({ filmSecond: 0 })!.position!, { x: 0.2, y: 0.98, z: 0.03 }, EXACT));
  const [arm] = arms;
  assert.equal(arms.length, 1);
  assert.deepEqual(arm!.terms!({ filmSecond: 2 })!.on, { performer: "a", bone: "leftLowerArm" });
  assert.equal(goal(arm!, 2).reach, "exact");
  // No contact of a touch takes a share of the weight.
  assert.ok(contacts!.every(({ kind, load }) => kind === "grip" || load === 0));
});

test("two hands that name each other are one joint in the middle of both references", () => {
  const { arms, pins } = prepared(
    walk("a", { role: "lead", partner: "b", holds: [
      { kind: "grip", effector: { type: "hand", side: "left", surface: "grip" }, on: site("palmRight") }] }),
    walk("b", { role: "follow", partner: "a", anchor: "walk", holds: [
      { kind: "grip", effector: { type: "hand", side: "right", surface: "grip" }, on: site("palmLeft") }] }),
  );
  assert.equal(pins!.length, 0);
  const [lead, follow] = arms;
  const leading = goal(lead!, 2);
  assert.equal(leading.reach, "along");
  assert.equal(lead!.terms!({ filmSecond: 2 })!.on, null);
  const palmFrame = Rigid.prepareCompose({ position: leading.point, rotation: leading.rotation! })(flat(0, -0.05, 0));
  assert.ok(vclose(palmFrame.position, { x: 0.3, y: 0.8, z: 2 }, EXACT));
  // The palm of the leader faces back, and its fingers point down.
  assert.ok(nclose(Q.rotateVector(palmFrame.rotation, { x: 0, y: 1, z: 0 }).z, -1, EXACT));
  assert.ok(nclose(Q.rotateVector(palmFrame.rotation, { x: 0, y: 0, z: 1 }).y, -1, EXACT));
  // The follower lays its palm on the leader's, wherever that goes.
  const following = goal(follow!, 2);
  assert.equal(following.reach, "exact");
  assert.deepEqual(follow!.terms!({ filmSecond: 2 })!.on, { performer: "a", bone: "leftHand" });
  const laid = Rigid.prepareCompose({ position: following.point, rotation: following.rotation! })(flat(0, -0.05, 0));
  assert.ok(vclose(laid.position, { x: 0.2, y: 0.8, z: 2 }, EXACT));
  assert.ok(vclose(Q.rotateVector(laid.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: -1, z: 0 }, EXACT));
});

test("a declared place holds the leading hand, and the partner's palm counts from there", () => {
  const at = { type: "world", transform: flat(0.3, 1.9, 2) } as const;
  const { arms } = prepared(
    walk("a", { role: "lead", partner: "b", holds: [{ kind: "bear", effector: palm("left"), on: site("palmRight"), at }] }),
    walk("b", { role: "follow", partner: "a", anchor: "walk", holds: [{ kind: "bear", effector: palm("right"), on: site("palmLeft") }] }),
  );
  const hands = arms.map((track) => {
    const { point, rotation: turned, reach } = goal(track, 2);
    assert.equal(reach, "exact");
    return Rigid.prepareCompose({ position: point, rotation: turned! })(flat(0, -0.05, 0));
  });
  for (const { position } of hands) assert.ok(vclose(position, at.transform.position, EXACT));
  const [up, down] = hands.map((hand) => Q.rotateVector(hand.rotation, { x: 0, y: 1, z: 0 }));
  assert.ok(vclose(up!, { x: -down!.x, y: -down!.y, z: -down!.z }, EXACT));
});

test("a touch keeps its own window, and one that opens before it closes is refused in seconds", () => {
  const late = prepared(walk("a", { role: "lead", partner: "b", delay: 0.5, holds: [
    { kind: "bear", effector: palm("left"), on: site("shoulderRight") }] }));
  assert.equal(late.contacts![0]!.start, 1.5);
  assert.equal(late.arms[0]!.start, 1);
  const refused = prepareLinkedWalk(context, [walk("a", { role: "lead", partner: "b", holds: [
    { kind: "bear", effector: palm("left"), on: site("shoulderRight"), start: "release", end: "walk" }] })]);
  assert.ok(!refused.success);
  assert.equal(refused.errors[0]!.kind, "timing");
  assert.ok(refused.errors[0]!.reason.includes("2 seconds"));
});
