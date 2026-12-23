import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionHumanMeeting as Meeting,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IRig } from "../performance/retainedRigs";
import { floorFigure } from "../test/human-floor/floorFigure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { prepareJoinedHands } from "./prepareJoinedHands";

const UP: Vector = { x: 0, y: 1, z: 0 };
const AHEAD: Vector = { x: 0, y: 0, z: 1 };
/** Metres and cosines, over the roundoff of a few rigid products on metre-scale figures. */
const PRECISION = 1e-9;
const INSTANTS = ["start", "near", "meet", "before", "change", "after", "part", "end"];
type Hold = Meeting.ILinkHold<string>;

/** A figure whose palms face its middle, without joint ranges but for the ones given. */
function figure(ranges: Partial<Record<string, NonNullable<IRig["skeleton"]>["bones"][number]["constraint"]>> = {}): IRig {
  const rig = floorFigure({ hanging: true });
  const skeleton = { ...rig.skeleton!, bones: rig.skeleton!.bones.map((bone) => ({ ...bone, constraint: ranges[bone.bone] ?? null })) };
  const palms = ([["palmLeft", "leftHand", -1], ["palmRight", "rightHand", 1]] as const).map(([name, bone, x]) => [name, { bone, frame: {
    position: { x: 0, y: -0.08, z: 0 }, rotation: Rotation.aimPlane(UP, AHEAD, { x, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }, 0) } }] as const);
  return { ...rig, human: false, skeleton, sites: new Map([...rig.sites, ...palms]) };
}

/** Two figures that face each other over a gap, the second one's left hand opposite the first one's right. */
function scene(first: IRig = figure(), second: IRig = figure(), gap: number = 0.6): IGoalContext {
  const rigs = new Map([["a", first], ["b", second]]);
  const roots = new Map<string, Frame>([
    ["a", { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }],
    ["b", { position: { x: 0, y: 0, z: gap }, rotation: Q.prepareAxisAngle(UP)(180) }],
  ]);
  return {
    rigs, actors: new Set(["a", "b"]), declarations: new Map(), driven: new Map(), terminal: 7,
    props: { declarations: [], sites: new Map() },
    base(id): Reader.ISubject {
      const pose = { skeleton: "figure", root: null, joints: [] };
      return { id, root: roots.get(id)!, bones: rigs.get(id)!.resolve!(pose), motion: { pose, expression: null },
        placement: null, frames: [], clinical: null, polygon: null, velocity: null, angularVelocity: null, limbs: [],
        travel: [], layers: [], coverage: null, surfaces: [], bindings: [] };
    },
  };
}

function act(performer: "a" | "b", holds: readonly Hold[], end: string = "part"): IHumanAction {
  return {
    parts: [{ type: "meetingLink", props: { role: "lead", partner: performer === "a" ? "b" : "a", start: "meet", end, holds } }],
    row: {
      performer, action: "dance", program: "dance", occurrence: { root: "dance", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 7 }, entryBase: "standing", exitBase: "standing",
      defaults: [], variations: [], requested: undefined, decisive: null, events: [],
      instants: INSTANTS.map((name, filmSecond) => ({ name, filmSecond })),
    },
  };
}

function touch(side: AutoMovieHumanSide, more: Partial<Hold> = {}): Hold {
  return { kind: "grip", effector: { type: "hand", side },
    on: { type: "site", site: side === "right" ? "palmLeft" : "palmRight" }, ...more };
}

function world(x: number, y: number, z: number): Target {
  return { type: "world", transform: { position: { x, y, z }, rotation: Q.identity() } };
}

function prepared(context: IGoalContext, a: readonly Hold[], b: readonly Hold[]): prepareJoinedHands.IPrepared {
  const result = prepareJoinedHands(context, [act("a", a), act("b", b)], new Set());
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
}

function goal(context: IGoalContext, track: IGoalTrack, filmSecond: number): Goal {
  const result = track.at({ filmSecond }, context.base(track.performer, { filmSecond })!);
  assert.ok(result.success && result.value);
  return result.value;
}

/** The world frame of the joined palm under a goal. */
function palm(context: IGoalContext, track: IGoalTrack, filmSecond: number): Frame {
  const { point, rotation } = goal(context, track, filmSecond);
  const site = track.limb === "rightArm" ? "palmRight" : "palmLeft";
  return Rigid.prepareCompose({ position: point, rotation: rotation! })(context.rigs.get(track.performer)!.sites.get(site)!.frame);
}

function admitted(context: IGoalContext, track: IGoalTrack, filmSecond: number): boolean {
  const owner = context.base(track.performer, { filmSecond })!;
  return prepareLimbFit(context.rigs.get(track.performer)!, track.limb)!(
    owner.root, owner.motion!.pose, owner.bones!, goal(context, track, filmSecond), track.action).success;
}

describe("prepareJoinedHands", () => {
  it("lays both palms on each other at the declared place", () => {
    const context = scene();
    const at: Target = world(-0.25, 1.1, 0.3);
    const { arms, holds } = prepared(context, [touch("right", { at })], [touch("left", { at })]);
    assert.equal(holds.size, 2);
    const [first, second] = arms.map((arm) => palm(context, arm, 4));
    assert.ok(vclose(first!.position, { x: -0.25, y: 1.1, z: 0.3 }, PRECISION));
    assert.ok(vclose(second!.position, { x: -0.25, y: 1.1, z: 0.3 }, PRECISION));
    const [n, m] = [first!, second!].map(({ rotation }) => Q.rotateVector(rotation, UP));
    const [s, t] = [first!, second!].map(({ rotation }) => Q.rotateVector(rotation, AHEAD));
    assert.ok(nclose(V.dot(n!, m!), -1, PRECISION));
    assert.ok(nclose(V.dot(s!, t!), 1, PRECISION));
  });

  it("meets between both hands as high as both arms reach without a declared place", () => {
    const context = scene();
    const { arms } = prepared(context, [touch("right")], [touch("left")]);
    // Both shoulders are 1.4 m high and 0.3 m from the middle. The links of an arm are 0.3 m and 0.27 m long.
    const height: number = 1.4 - Math.sqrt(0.57 ** 2 - 0.3 ** 2);
    for (const arm of arms) assert.ok(vclose(palm(context, arm, 4).position, { x: -0.2, y: height, z: 0.3 }, PRECISION));
    // Bodies that stand closer meet lower.
    const near = scene(figure(), figure(), 0.05);
    for (const arm of prepared(near, [touch("right")], [touch("left")]).arms) assert.ok(palm(near, arm, 4).position.y < height);
  });

  it("keeps each touch to its own span and tells it from both sides", () => {
    const context = scene();
    const span = { start: "before", end: "after" };
    const { arms, contacts } = prepared(context, [touch("right", span)], [touch("left", span)]);
    // The way there takes the phase before the touch and the way back the one after it.
    assert.deepEqual(arms.map(({ start, end, freeArm }) => [start, freeArm?.arrival, freeArm?.release, end]), [[2, 3, 5, 6], [2, 3, 5, 6]]);
    assert.deepEqual(contacts.map(({ performer, part, start, end, kind, counterpart }) => [performer, part, start, end, kind, counterpart]),
      [["a", "rightHand", 3, 5, "grip", "b"], ["b", "leftHand", 3, 5, "grip", "a"]]);
    assert.equal(goal(context, arms[0]!, 2.5).touch, undefined);
    assert.equal(goal(context, arms[0]!, 4).touch, true);
  });

  it("carries joined hands from one place to the next without parting them", () => {
    const context = scene();
    const low: Target = world(-0.25, 1, 0.3);
    const high: Target = world(-0.25, 1.4, 0.3);
    const holds = (side: AutoMovieHumanSide): Hold[] => [
      touch(side, { start: "meet", end: "change", at: low }), touch(side, { start: "change", end: "part", at: high })];
    const { arms } = prepared(context, holds("right"), holds("left"));
    assert.equal(arms.length, 2);
    // The change at 4 s takes the time between its neighbours at 3 s and 5 s.
    for (const [time, height] of [[2.5, 1], [3, 1], [4, 1.2], [5, 1.4], [5.5, 1.4]] as const)
      for (const arm of arms) assert.ok(nclose(palm(context, arm, time).position.y, height, PRECISION));
    const [first, second] = arms.map((arm) => palm(context, arm, 3.7).position);
    assert.ok(vclose(first!, second!, PRECISION));
  });

  it("turns the joined hands together until both arms are within their ranges", () => {
    const at: Target = world(-0.25, 1.1, 0.3);
    const holds = [[touch("right", { at })], [touch("left", { at })]] as const;
    const stiff = { flexion: { min: -20, max: 20 }, abduction: { min: -15, max: 15 }, twist: { min: -20, max: 20 } };
    const plain = scene();
    const free = prepared(plain, ...holds);
    const context = scene(figure(), figure({ leftHand: stiff }));
    const { arms } = prepared(context, ...holds);
    // The attitude that a figure without ranges takes does not fit the stiff wrist.
    assert.ok(!admitted(context, free.arms[1]!, 4));
    for (const arm of arms) for (const time of [2, 4, 6]) assert.ok(admitted(context, arm, time));
    const [first, second] = arms.map((arm) => palm(context, arm, 4));
    assert.ok(vclose(first!.position, second!.position, PRECISION));
    assert.ok(nclose(V.dot(Q.rotateVector(first!.rotation, UP), Q.rotateVector(second!.rotation, UP)), -1, PRECISION));
  });

  it("refuses a place that the arms do not reach", () => {
    const at: Target = world(-0.25, 2.4, 0.3);
    const result = prepareJoinedHands(scene(), [act("a", [touch("right", { at })]), act("b", [touch("left", { at })])], new Set());
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.kind, "reach");
  });

  it("takes a hand that declares nothing to the place that its partner's touch declares", () => {
    const context = scene();
    const { arms, contacts, holds } = prepared(context, [touch("right", { at: world(-0.25, 1.1, 0.3) })], []);
    assert.equal(holds.size, 1);
    assert.deepEqual(arms.map(({ performer, limb, start, end }) => [performer, limb, start, end]), [["a", "rightArm", 0, 7], ["b", "leftArm", 0, 7]]);
    const [first, second] = arms.map((arm) => palm(context, arm, 4));
    assert.ok(vclose(first!.position, { x: -0.25, y: 1.1, z: 0.3 }, PRECISION));
    assert.ok(vclose(second!.position, first!.position, PRECISION));
    assert.ok(nclose(V.dot(Q.rotateVector(first!.rotation, UP), Q.rotateVector(second!.rotation, UP)), -1, PRECISION));
    for (const arm of arms) assert.ok(admitted(context, arm, 4));
    // Only the hand that declares the touch holds on.
    assert.deepEqual(contacts.map(({ performer, part, counterpart }) => [performer, part, counterpart]), [["a", "rightHand", "b"]]);
  });

  it("leaves a touch that only one of the two declares to other laws", () => {
    const { arms, holds } = prepared(scene(), [touch("right")], []);
    assert.equal(arms.length + holds.size, 0);
  });
});
