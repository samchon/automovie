import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionHumanMeeting as Meeting,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";
import { floorFigure } from "../test/human-floor/floorFigure";
import type { IGoalContext } from "./IGoalContext";
import { prepareJoinedHands } from "./prepareJoinedHands";
import { prepareTouchLeans } from "./prepareTouchLeans";

const UP: Vector = { x: 0, y: 1, z: 0 };
const AHEAD: Vector = { x: 0, y: 0, z: 1 };
/** Metres, over the last pass of the hinge and the roundoff of metre-scale figures. */
const PRECISION = 1e-6;
/** The two links of a figure's arm. */
const ARM = 0.57;
const INSTANTS = ["start", "near", "meet", "before", "change", "after", "part", "end"];
type Hold = Meeting.ILinkHold<string>;

/** A figure whose palms face its middle and whose chest has a site in front. */
function figure(): IRig {
  const rig = floorFigure({ hanging: true });
  const palms = ([["palmLeft", "leftHand", -1], ["palmRight", "rightHand", 1]] as const).map(([name, bone, x]) => [name, { bone, frame: {
    position: { x: 0, y: -0.08, z: 0 }, rotation: Rotation.aimPlane(UP, AHEAD, { x, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }, 0) } }] as const);
  const sternum = ["sternum", { bone: "chest", frame: { position: { x: 0, y: 0, z: 0.1 }, rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90) } }] as const;
  return { ...rig, human: false, sites: new Map([...rig.sites, ...palms, sternum]) };
}

/** Two figures that face each other over a gap. */
function scene(gap: number): IGoalContext & { readonly reads: string[] } {
  const rigs = new Map([["a", figure()], ["b", figure()]]);
  const roots = new Map<string, Frame>([
    ["a", { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }],
    ["b", { position: { x: 0, y: 0, z: gap }, rotation: Q.prepareAxisAngle(UP)(180) }],
  ]);
  const reads: string[] = [];
  return {
    reads, rigs, actors: new Set(["a", "b"]), declarations: new Map(), driven: new Map(), terminal: 7,
    props: { declarations: [], sites: new Map() },
    base(id): Reader.ISubject {
      reads.push(id);
      const pose = { skeleton: "figure", root: null, joints: [] };
      return { id, root: roots.get(id)!, bones: rigs.get(id)!.resolve!(pose), motion: { pose, expression: null },
        placement: null, frames: [], clinical: null, polygon: null, velocity: null, angularVelocity: null, limbs: [],
        travel: [], layers: [], coverage: null, surfaces: [], bindings: [] };
    },
  };
}

function act(performer: "a" | "b", ...holds: Hold[]): IHumanAction {
  return {
    parts: [{ type: "meetingLink", props: { role: "lead", partner: performer === "a" ? "b" : "a", start: "meet", end: "part", holds } }],
    row: {
      performer, action: "dance", program: "dance", occurrence: { root: "dance", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 7 }, entryBase: "standing", exitBase: "standing",
      defaults: [], variations: [], requested: undefined, decisive: null, events: [],
      instants: INSTANTS.map((name, filmSecond) => ({ name, filmSecond })),
    },
  };
}

function touch(side: AutoMovieHumanSide, site: string, at?: Target): Hold {
  return { kind: "grip", start: "meet", effector: { type: "hand", side }, on: { type: "site", site }, ...(at ? { at } : {}) };
}

function leans(context: IGoalContext, actions: readonly IHumanAction[], contacts: readonly Reader.IContact[] = []): ReadonlyMap<string, ApplyGoals> {
  return prepareTouchLeans(context, actions, contacts, new Set());
}

function leaned(context: IGoalContext, solved: ReadonlyMap<string, ApplyGoals>, id: string, filmSecond: number): Reader.ISubject {
  const owner = context.base(id, { filmSecond })!;
  const result = solved.get(id)?.({ filmSecond }, owner) ?? { success: true as const, value: owner };
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
}

function joint({ root, bones }: Reader.ISubject, bone: Bone): Vector {
  return Rigid.preparePoint(root)(bones![Index[bone]]!.worldPosition);
}

describe("prepareTouchLeans", () => {
  const joined = [act("a", touch("right", "palmLeft")), act("b", touch("left", "palmRight"))];

  it("leans both bodies until their hands meet, on feet that stay", () => {
    const context = scene(1.4);
    assert.ok(!prepareJoinedHands(context, joined, new Set()).success);
    const solved = leans(context, joined);
    const [a, b] = [leaned(context, solved, "a", 4), leaned(context, solved, "b", 4)];
    // The arms' roots are 1.4 m apart, 0.7 m from the middle between them.
    const middle: Vector = { x: -0.2, y: 1.4, z: 0.7 };
    assert.ok(nclose(V.distance(joint(a, "rightUpperArm"), middle), ARM, PRECISION));
    assert.ok(nclose(V.distance(joint(b, "leftUpperArm"), middle), ARM, PRECISION));
    for (const [id, body] of [["a", a], ["b", b]] as const) for (const foot of ["leftFoot", "rightFoot"] as const)
      assert.ok(vclose(joint(body, foot), joint(context.base(id, { filmSecond: 4 })!, foot), PRECISION));
    const after = prepareJoinedHands({ ...context, base: (id, { filmSecond }) => leaned(context, solved, id, filmSecond) }, joined, new Set());
    assert.ok(after.success, after.success ? "" : JSON.stringify(after.errors));
    assert.equal(after.value.arms.length, 2);
  });

  it("leans on the way to the touch and is upright before and after it", () => {
    const context = scene(1.4);
    const solved = leans(context, joined);
    const ahead = (time: number): number => joint(leaned(context, solved, "a", time), "rightUpperArm").z;
    // The way there is the second from 1 s and the way back the one from 6 s.
    for (const time of [0, 1, 7]) assert.ok(nclose(ahead(time), 0, PRECISION));
    assert.ok(ahead(1.5) > 0 && ahead(1.5) < ahead(2));
    assert.ok(nclose(ahead(2), ahead(6), PRECISION));
    assert.ok(nclose(ahead(1.5), ahead(6.5), PRECISION));
    // A root that has half its lack of 0.13 m left is as far from the middle.
    assert.ok(nclose(V.distance(joint(leaned(context, solved, "a", 1.5), "rightUpperArm"), { x: -0.2, y: 1.4, z: 0.7 }), 0.635, PRECISION));
  });

  it("changes nothing where the arms reach, and reads nobody outside the touch", () => {
    const context = scene(0.6);
    const solved = leans(context, joined);
    const owner = context.base("a", { filmSecond: 4 })!;
    const same = solved.get("a")!({ filmSecond: 4 }, owner);
    assert.equal(same.value, owner);
    context.reads.length = 0;
    assert.equal(solved.get("a")!({ filmSecond: 0.5 }, owner).value, owner);
    assert.equal(context.reads.length, 0);
  });

  it("brings a touched chest to its declared place", () => {
    const context = scene(0.6);
    // The site is 1.3 m high and 0.5 m before the first figure.
    const place: Vector = { x: 0.05, y: 1.22, z: 0.38 };
    const at: Target = { type: "world", transform: { position: place, rotation: Q.identity() } };
    const solved = leans(context, [act("a", touch("right", "sternum", at))]);
    const body = leaned(context, solved, "b", 4);
    const chest = body.bones![Index.chest]!;
    assert.ok(vclose(Rigid.preparePoint(body.root)(Rigid.preparePoint(Rigid.bone(chest))({ x: 0, y: 0, z: 0.1 })), place, PRECISION));
    for (const foot of ["leftFoot", "rightFoot"] as const)
      assert.ok(vclose(joint(body, foot), joint(context.base("b", { filmSecond: 4 })!, foot), PRECISION));
    // The one who touches reaches the place with the arm alone.
    assert.ok(vclose(joint(leaned(context, solved, "a", 4), "rightUpperArm"), joint(context.base("a", { filmSecond: 4 })!, "rightUpperArm"), 0));
  });

  it("asks a body for nothing at a place that it carries itself", () => {
    const context = scene(1.4);
    const at: Target = { type: "offset", of: { type: "site", site: "sternum" }, axes: "world",
      transform: { position: { x: -0.2, y: 0.1, z: 0.1 }, rotation: Q.identity() } };
    const solved = leans(context, [act("a", touch("right", "palmLeft", at)), act("b", touch("left", "palmRight"))]);
    assert.ok(!solved.has("a"));
    assert.ok(solved.has("b"));
  });

  it("leaves a body that more than its feet bear as its act has it", () => {
    const seat: Reader.IContact = { performer: "a", action: "dance", part: "seat", start: 0, end: 7, kind: "seat", counterpart: "b",
      support: { kind: "person", subject: "b", type: "bone", bone: "hips" } };
    const solved = leans(scene(1.4), joined, [seat]);
    assert.ok(!solved.has("a"));
    assert.ok(solved.has("b"));
  });
});
