import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryQuaternion as Q, AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type {
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionHumanPartLimb as Limb,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { mergeGrips } from "../human-action/mergeGrips";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IRig, Rigs } from "../performance/retainedRigs";
import { goalFrame } from "./goalFrame";
import { goalLinks } from "./goalLinks";
import { goalSites, type IGoalTrack, prepareGoals } from "./prepareGoals";
import { segmentSocket } from "./segmentSocket";

const zero = { x: 0, y: 0, z: 0 };
const rotation = { ...zero, w: 1 };
const origin: Frame = { position: zero, rotation };
const normal = { ...zero, y: 1 };
const forward = { ...zero, z: 1 };
const palm = { ...zero, y: 0.04 };
const right = { type: "hand", side: "right", surface: "palm" } as const;
const body: IRig = {
  parents: new Map([["rightHand", "rightLowerArm"], ["rightLowerArm", "rightUpperArm"], ["chest", null]]),
  sites: new Map([
    ["palmRight", { bone: "rightHand", frame: { position: palm, rotation } }],
    ["sternum", { bone: "chest", frame: { position: forward, rotation } }],
  ]),
};
const rigs: Rigs = new Map([["a", body], ["b", body]]);
const props: IRetainedProps = { declarations: [], sites: new Map() };
// Allow roundoff from two rigid products on metre-scale coordinates.
const precision = 32 * Number.EPSILON;

function actor(id: string, root: Frame = origin): Reader.ISubject {
  const bones: IAutoMovieResolvedBone[] = [];
  for (const bone of ["rightHand", "rightLowerArm", "chest"] as const)
    bones[Index[bone]] = { bone, worldPosition: bone === "rightLowerArm" ? normal : zero,
      localRotation: rotation, worldRotation: rotation };
  return { id, root, bones, motion: null, placement: null, frames: [], clinical: null, polygon: null,
    velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [] };
}

function action(performer: string, ...parts: IHumanAction.Part[]): IHumanAction {
  return { parts, row: {
    performer, action: "offer", program: "gesture", occurrence: { root: "offer", path: [], iterations: [] },
    role: null, overlay: null, entry: 0, interval: { start: 0, end: 4 }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, decisive: null, events: [],
    instants: ["start", "meet", "release", "next", "end"].map((name, filmSecond) => ({ name, filmSecond })),
  } };
}

function snapshot(...humans: IHumanAction[]): IPerformanceSnapshot {
  return { selection: { target: "performance", id: "gesture" }, environment: undefined, groupContacts: [],
    performers: [], simulations: [], props: [], forces: [],
    timing: { interval: { start: 0, end: 4 }, humans, performers: ["a", "b"], actions: humans.map(({ row }) => row),
      tracks: [], calls: [], cues: [], events: [], interactions: [] } };
}

function prepare(...actions: IHumanAction[]) {
  return prepareGoals(snapshot(...actions), props, rigs, [actor("a"), actor("b")], (id) => actor(id));
}

test("a palm throw replaces only the matching passive carry before release", () => {
  const thrower = action("a", {
    type: "reachArm", props: { side: "right", stages: [{ type: "goal", start: "meet",
      goal: { effector: right, target: { type: "world", transform: origin } } }] },
  }, {
    type: "custodyLaunch", props: { holding: true, prop: "ball", sides: ["right"], time: "release",
      aim: { type: "target", target: { type: "world", transform: origin }, duration: 1, tolerance: 0 } },
  });
  const result = prepare(thrower);
  assert.ok(result.success);
  const reach = result.value.arms[0]!;
  const tail = { ...reach, held: undefined, transport: { prop: "ball", stop: 0 } };
  assert.deepEqual(mergeGrips([tail], [reach]), [reach]);
  for (const transport of [{ prop: "other", stop: 0 }, { prop: "ball", stop: 1 }])
    assert.equal(mergeGrips([{ ...tail, transport }], [reach]).length, 2);
});

test("a repeated withdrawal follows the moving surface once per seek, independent of count", () => {
  const target = { type: "site", entity: "b", site: "sternum" } as const;
  const stroke = action("a", { type: "reachArm", props: {
    side: "right", back: "end", stages: [{ type: "goal", start: "meet", end: "next", touch: true,
      goal: { effector: right, target, track: "live", align: "contact", delay: 0 } }],
  } }, { type: "of", props: {
    effector: right, start: "meet", end: "next", count: 1048576, stroke: { type: "between",
      from: { effector: right, target },
      to: { effector: right, target: { type: "offset", of: target,
        transform: { position: { ...zero, y: 0.08 }, rotation } } },
    },
  } });
  let reads = 0;
  const result = prepareGoals(snapshot(stroke), props, rigs, [actor("a"), actor("b")], (id, instant) => {
    if (id === "a") return actor(id);
    ++reads;
    return actor(id, { position: { ...zero, x: instant.filmSecond }, rotation });
  });
  assert.ok(result.success);
  assert.equal(result.value.consumed.size, 2);
  const track = result.value.arms[0]!;
  const prepared = reads;
  for (const t of [2, 1, 2 + 2 ** -20, 2]) {
    const y = t > 2 ? 0.12 : 0.04;
    assert.ok(vclose(read(track, t).point, { x: t, y, z: 1 }, precision));
  }
  assert.equal(reads - prepared, 4);
  const response = action("b");
  const answering = prepare(stroke, { ...response, row: { ...response.row, entry: 1, interval: { start: 1, end: 4 } } });
  assert.ok(answering.success);
  const away = 1 - 2 ** -20;
  assert.equal(answering.value.arms[0]!.freeArm?.arrival, away);
  assert.ok(vclose(read(answering.value.arms[0]!, away).point, { x: 0, y: 0.12, z: 1 }, precision));
  assert.ok(vclose(read(answering.value.arms[0]!, 1).point, { x: 0, y: 0.04, z: 1 }, precision));
  assert.equal(answering.value.arms[0]!.freeArm?.release, 3);
  const moving = prepare(stroke, response);
  assert.ok(moving.success);
  assert.equal(moving.value.arms[0]!.freeArm, undefined);
});

test("a repeated stroke joins two unrelated places, each on its own carrier", () => {
  const near = { effector: right, target: { type: "world", transform: { position: forward, rotation } }, align: "frame" } as const;
  const far = { effector: right, target: { type: "site", entity: "b", site: "sternum" }, align: "frame" } as const;
  const stroke = (from: Extract<IHumanAction.Part, { type: "of" }>["props"]["stroke"] & { type: "between" }) =>
    prepareGoals(snapshot(action("a",
      { type: "reachArm", props: { side: "right", back: "end", stages: [{ type: "goal", start: "meet", end: "next", goal: near }] } },
      { type: "of", props: { effector: right, start: "meet", end: "next", count: 1, stroke: from } },
    )), props, rigs, [actor("a"), actor("b")], (id, { filmSecond: x }) =>
      actor(id, id === "a" ? origin : { position: { ...zero, x }, rotation }));
  const result = stroke({ type: "between", from: { effector: right, target: near.target }, to: far });
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const track = result.value.arms[0]!;
  for (const [t, x] of [[2, 2], [1, 0], [3, 0], [2, 2]] as const)
    assert.ok(vclose(read(track, t).point, { x, y: -0.04, z: 1 }, precision));
  // At a quarter the minimum-jerk share is one half, and the partner stands at 1.5 m.
  assert.ok(vclose(read(track, 1.5).point, { x: 0.75, y: -0.04, z: 1 }, precision));
  assert.equal(stroke({ type: "between", from: far, to: near }).success, false, "a stroke that starts elsewhere than its goal");
});

test("a held tool strokes between two places of the moving body and stays rigid in the hand", () => {
  const holder: IRig = { ...body, sites: new Map([...body.sites, ["gripRight", { bone: "rightHand", frame: origin }]]) };
  const custody: Reader.ICustody[] = [{ prop: "comb", carrier: "a", site: "gripRight", bone: "rightHand", moving: false,
    frame: origin, interval: { start: 0, end: 4 } }];
  const from = { effector: { type: "held", prop: "comb", site: "teeth" }, target: { type: "site", site: "sternum" }, align: "frame" } as const;
  const to = { ...from, offset: { position: { ...zero, x: 0.2 }, rotation } };
  const result = prepareGoals(snapshot(action("a", { type: "reachArm", props: { side: "right", back: "end", stages: [
    { type: "goal", start: "meet", goal: from },
    { type: "stroke", start: "meet", end: "next", count: 2, stroke: { type: "between", from, to } },
  ] } })), { declarations: [{ id: "comb", frame: origin, points: {} }],
    sites: new Map([["comb", new Map([["teeth", { position: { ...zero, z: 0.1 }, rotation }]])]]) },
  new Map([["a", holder]]), [actor("a")], (id) => actor(id), custody);
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const track = result.value.arms[0]!;
  // The teeth lie 0.1 m ahead of the wrist and the sternum 1 m ahead of the root.
  for (const [t, x] of [[1.5, 0.2], [1, 0], [2.5, 0.2], [2, 0], [1.25, 0.1]] as const)
    for (const step of [0, 3])
      assert.ok(vclose(read(track, t, actor("a", { position: { ...zero, x: step }, rotation })).point,
        { x: step + x, y: 0, z: 0.9 }, precision));
});

test("a wiping palm arrives at the nearest circle point and stays on its slab in random seeks", () => {
  const frame = { type: "world", transform: { position: forward, rotation } } as const;
  const wipe = action("a", { type: "reachArm", props: {
    side: "right", back: "end", stages: [{ type: "trace", start: "meet", end: "next",
      effector: right, frame, path: { type: "circle", radius: 0.25, turns: 2 }, align: "contact",
      contact: { type: "slab", normal: { ...zero, y: -1 }, of: frame },
    }],
  } });
  assert.deepEqual(goalSites([wipe], "a"), ["palmRight"]);
  const result = prepare(wipe);
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  for (const t of [3, 1, 2, 1]) {
    const goal = read(track, t);
    assert.ok(goal.touch && vclose(goal.point, { x: 0, y: 0.04, z: 0.75 }, precision));
  }
  assert.ok(vclose(read(track, 1.25).point, { x: 0.25, y: 0.04, z: 1 }, precision));
  assert.ok(vclose(read(track, 4).point, zero, precision));
});

test("a body-relative stroke follows the current performer on arbitrary cycle seeks", () => {
  const goal = (z: number) => ({ effector: right, align: "frame", target: {
    type: "proportional", of: { type: "root" }, z: { metres: z },
  } } as const);
  const stroke = action("a", { type: "reachArm", props: {
    side: "right", back: "end", stages: [
      { type: "goal", start: "meet", goal: goal(1) },
      { type: "stroke", start: "meet", end: "next", count: 1048576,
        stroke: { type: "between", from: goal(1), to: goal(0.5) } },
    ],
  } });
  let reads = 0;
  const result = prepareGoals(snapshot(stroke), props, rigs, [actor("a")], (id) => {
    ++reads;
    return actor(id);
  });
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  const prepared = reads;
  for (const [offset, z] of [[1, 0.5], [0, 1], [0.5, 0.75], [1, 0.5]] as const) {
    const owner = { ...actor("a"), root: { position: { ...zero, x: offset }, rotation } };
    const target = track.at({ filmSecond: 2 + offset * 2 ** -20 }, owner);
    assert.ok(target.success && target.value);
    assert.ok(vclose(target.value.point, { x: offset, y: -0.04, z }, precision));
  }
  assert.equal(reads, prepared);
});

test("a million socket strokes share one fitted pair and preserve the exact return on seeks", () => {
  const mouth = { type: "world", transform: { position: forward, rotation } } as const;
  const goal = { effector: right, target: mouth };
  const stroke = action("a", { type: "reachArm", props: {
    side: "right", back: "end", stages: [
      { type: "stroke", start: "meet", end: "next", count: 1048576,
        stroke: { type: "between", from: goal, to: {
          effector: right, target: { type: "within", of: mouth, depth: 0.25 },
        } } },
    ],
  } });
  let reads = 0;
  const result = prepareGoals(snapshot(stroke), props, rigs, [actor("a")], (id) => {
    ++reads;
    return actor(id);
  });
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  const prepared = reads;
  for (const t of [3, 1, 2, 1])
    assert.ok(vclose(read(track, t).point, { x: 0, y: -0.04, z: 1 }, precision));
  assert.ok(vclose(read(track, 2 + 2 ** -20).point, { x: 0, y: -0.29, z: 1 }, precision));
  assert.equal(reads, prepared);
});

test("a rebound keeps the declared attitude and rises only between ordered beats", () => {
  const trace = (times: string[], rise = 0.5) => action("a", { type: "reachArm", props: {
    side: "right", back: "end", stages: [{
      type: "trace", start: "meet", end: "next", times, effector: right,
      frame: { type: "world", transform: origin },
      path: { type: "rebound", size: 0.2, rise, from: normal, points: [zero, forward] },
    }],
  } });
  const times = ["meet", "release", "next"];
  const result = prepare(trace(times));
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  for (const [time, y, z] of [[2.5, 0.1, 0.1], [1.5, 0.1, 0], [2, 0, 0], [3, 0, 0.2]] as const) {
    const goal = read(track, time);
    assert.ok(goal.rotation && vclose(Q.rotateVector(goal.rotation, normal), normal, precision));
    assert.ok(vclose(goal.point, { x: 0, y: y - palm.y, z }, precision));
  }
  assert.ok(!prepare(trace(["meet", "meet", "next"])).success);
  assert.ok(!prepare(trace(times, -1)).success);
});

test("a repeated circle approaches its first point and never revisits the base during seeks", () => {
  const frame = { type: "world", transform: { position: forward, rotation } } as const;
  const stroke = action("a", { type: "reachArm", props: {
    side: "right", back: "end", stages: [
      { type: "goal", start: "meet", goal: { effector: right, target: frame } },
      { type: "stroke", start: "meet", end: "next", count: 1048576, effector: right,
        stroke: { type: "trace", effector: right, frame, path: { type: "circle", radius: 0.25, start: 0 } } },
    ],
  } });
  let reads = 0;
  const result = prepareGoals(snapshot(stroke), props, rigs, [actor("a")], (id) => {
    ++reads;
    return actor(id);
  });
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  const prepared = reads;
  assert.equal(prepared, 2, "one entry for frame and approach, one return for withdrawal");
  for (const t of [3, 1, 2, 1])
    assert.ok(vclose(read(track, t).point, { x: 0.25, y: -0.04, z: 1 }, precision));
  assert.ok(vclose(read(track, 2 + 2 ** -21).point, { x: 0, y: -0.04, z: 1.25 }, precision));
  assert.equal(reads, prepared);
});

test("a stroke's effector offset turns the hand without tipping its circle", () => {
  const frame = { type: "world", transform: { position: forward, rotation } } as const;
  const offset = { position: { ...zero, y: 0.1 }, rotation: Q.prepareAxisAngle({ ...zero, x: 1 })(90) };
  const result = prepare(action("a", { type: "reachArm", props: {
    side: "right", back: "end", stages: [
      { type: "goal", start: "meet", goal: { effector: right, target: frame, offset } },
      { type: "stroke", start: "meet", end: "next", count: 1048576, effector: right,
        stroke: { type: "trace", effector: right, frame, path: { type: "circle", radius: 0.25, start: 0 } } },
    ],
  } }));
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  for (const t of [1, 3, 2]) {
    const goal = read(track, t);
    assert.ok(vclose(goal.point, { x: 0.25, y: 0.1, z: 0.96 }, precision));
    assert.ok(vclose(Q.rotateVector(goal.rotation!, forward), { ...zero, y: -1 }, precision));
  }
  assert.ok(vclose(read(track, 2 + 2 ** -21).point, { x: 0, y: 0.1, z: 1.21 }, precision));
});

test("a point reach binds the posed distal contact once in wrist coordinates", () => {
  const press = action("a", { type: "reachArm", props: {
    side: "right", shape: "point", start: "start", back: "end",
    stages: [{ type: "goal", start: "meet", end: "release", goal: {
      effector: { ...right, surface: "indexTip" }, target: { type: "world", transform: origin },
    } }],
  } });
  const owner = actor("a");
  const bones = [...owner.bones!];
  const turn = Q.prepareAxisAngle(normal)(90);
  bones[Index.rightHand] = { ...bones[Index.rightHand]!, worldPosition: normal, worldRotation: turn };
  bones[Index.rightIndexDistal] = { bone: "rightIndexDistal", worldPosition: { x: 0.1, y: 1, z: 0 },
    worldRotation: turn, localRotation: rotation };
  const subject = { ...owner, bones };
  const rig: IRig = { ...body, sites: new Map([["indexTipRight", {
    bone: "rightIndexDistal", frame: { position: { ...zero, z: 0.02 }, rotation },
  }]]) };
  let reads = 0;
  const result = prepareGoals(snapshot(press), props, new Map([["a", rig]]), [subject], () => {
    ++reads;
    return subject;
  });
  assert.ok(result.success);
  const prepared = reads;
  for (let i = 0; i < 100; ++i) {
    const goal = read(result.value.arms[0]!, 1 + i / 100, subject);
    assert.ok(vclose(goal.point, { ...zero, z: -0.12 }, precision));
    assert.ok(goal.contact && vclose(goal.contact, { ...zero, z: 0.12 }, precision));
  }
  assert.equal(reads, prepared);
  assert.ok(!prepare(press).success);
});

test("a bearing palm follows the posed thigh skin half a hand above the knee", () => {
  const hold = action("a", { type: "bearingBear", props: {
    effector: right, start: "meet", end: "release",
    target: { type: "place", name: "segmentSkin", bone: "rightUpperLeg", child: "rightLowerLeg",
      inset: 0.5, outward: { x: 0, y: 0, z: 1 } },
  } });
  const rest = { translation: zero, rotation, scale: { x: 1, y: 1, z: 1 } };
  const rig: IRig = {
    ...body, measures: new Map([["hand", 0.2]]),
    skeleton: { id: "legs", bones: [
      { bone: "rightUpperLeg", parent: null, rest, constraint: null },
      { bone: "rightLowerLeg", parent: "rightUpperLeg",
        rest: { ...rest, translation: { ...zero, y: -0.4 } }, constraint: null },
    ] },
    geometry: { joints: [], segments: [{ bone: "rightUpperLeg", shapes: [{
      kind: "sphere", id: "thigh", material: "", radius: 0.08,
      transform: { position: { ...zero, y: -0.3 }, rotation },
    }] }] },
  };
  const station = { type: "place", name: "segmentSkin", bone: "rightUpperLeg", child: "rightLowerLeg",
    inset: 0.5, outward: { ...zero, x: -2 } } as const;
  const lateral = segmentSocket(rig, station, "hold");
  assert.ok(lateral.success && vclose(lateral.value.frame.position, { ...zero, x: -0.08, y: -0.3 }, precision));
  assert.ok(!segmentSocket(rig, { ...station, outward: zero }, "hold").success);
  assert.ok(!segmentSocket(rig, { ...station, inset: 3 }, "hold").success);
  assert.ok(!segmentSocket(rig, { ...station, child: "leftLowerLeg" }, "hold").success);
  const owner = actor("a");
  const bones = [...owner.bones!];
  bones[Index.rightUpperLeg] = { bone: "rightUpperLeg", worldPosition: normal,
    localRotation: rotation, worldRotation: rotation };
  const subject = { ...owner, bones };
  const result = prepareGoals(snapshot(hold), props, new Map([["a", rig]]), [subject], () => subject);
  assert.ok(result.success);
  assert.deepEqual(result.value.contacts?.map(({ kind, start, end }) => [kind, start, end]), [["bear", 1, 2]]);
  const track = result.value.arms[0]!;
  for (const z of [1, 0]) {
    const goal = read(track, 1 + z / 2, { ...subject, root: { ...origin, position: { ...zero, z } } });
    assert.ok(goal.rotation && goal.contact);
    const offset = Q.rotateVector(goal.rotation, goal.contact);
    assert.ok(nclose(goal.point.z + offset.z, z + 0.08, 1e-10));
    assert.ok(nclose(goal.point.y + offset.y, 0.7, 1e-10));
    assert.ok(vclose(Q.rotateVector(goal.rotation, normal), { ...zero, z: -1 }, 1e-9));
  }
  const missing = prepare(hold);
  assert.ok(!missing.success && missing.errors[0]?.kind === "reference");
});

function read(track: IGoalTrack, filmSecond: number, owner = actor(track.performer)): Goal {
  const result = track.at({ filmSecond }, owner);
  assert.ok(result.success && result.value);
  return result.value;
}

function five(subject: "a" | "b", at?: Target, end = "release"): IHumanAction {
  const roles = [{ name: "first", subject: "a", side: "right" }, { name: "second", subject: "b", side: "right" }] as const;
  const role = subject === "a" ? "first" : "second";
  return action(subject, { type: "reachArm", props: {
    side: "right", back: "end", stages: [{ type: "goal", start: "meet", end, touch: true,
      goal: { effector: right, align: "frame", target: {
        type: "meeting", role, meeting: { kind: "highFive", roles, at },
      } } }],
  } });
}

test("clasped palms pump together in world up and stay opposed through release", () => {
  const roles = [{ name: "first", subject: "a", side: "right" }, { name: "second", subject: "b", side: "right" }] as const;
  const meeting = { kind: "handshake", roles, at: { type: "world", transform: origin } } as const;
  const frames = {
    first: { type: "meeting", role: "first", meeting },
    second: { type: "meeting", role: "second", meeting },
  } as const;
  function pump(role: keyof typeof frames, amplitude = 0.08, count = 2) {
    return action(role === "first" ? "a" : "b", { type: "reachArm", props: {
      side: "right", back: "end", stages: [{ type: "goal", start: "meet", end: "next", touch: true,
        goal: { effector: right, align: "frame", target: frames[role] } }],
    } }, { type: "of", props: {
      start: "meet", end: "release", effector: right, count,
      stroke: { type: "meeting", meeting: { frames, dwell: 2, width: 0.08 }, amplitude },
    } });
  }
  const result = prepare(pump("first"), pump("second"));
  assert.ok(result.success);
  for (const track of result.value.arms) {
    assert.equal(track.freeArm?.arrival, 1);
    assert.equal(track.freeArm?.release, 3);
    assert.equal(track.freeArm?.clasp, true);
    assert.equal(track.freeArm?.fixed, false);
  }
  // Keep the opposing axes aligned through separation, even when seeking
  // backwards from withdrawal. At contact both material positions coincide.
  for (const t of [3.25, 0.75, 3.5, 0.5, 0.75]) {
    const a = read(result.value.arms[0]!, t);
    const b = read(result.value.arms[1]!, t);
    assert.ok(a.point.y + palm.y < b.point.y - palm.y);
    assert.ok(nclose(a.point.y, -b.point.y, precision));
    assert.ok(vclose(Q.rotateVector(a.rotation!, normal), normal, precision));
    assert.ok(vclose(Q.rotateVector(b.rotation!, normal), { ...zero, y: -1 }, precision));
  }
  for (const t of [3, 1.75, 1.5, 1.25, 2.5, 1]) {
    const y = t === 1.25 || t === 1.75 ? 0.08 : 0;
    const a = read(result.value.arms[0]!, t);
    const b = read(result.value.arms[1]!, t);
    assert.ok(vclose(a.point, { ...zero, y: y - palm.y }, precision));
    assert.ok(vclose(b.point, { ...zero, y: y + palm.y }, precision));
    assert.deepEqual(b.rotation, { ...zero, x: 1, w: 0 });
  }
  assert.ok(!prepare(pump("first"), pump("second", -0.08)).success);
  assert.ok(!prepare(pump("first"), pump("second", 0.08, 1)).success);

  // A diagonal thumb base gives each palm half a 45 degree turn. The
  // frame is read only at binding, even for a million pump repetitions.
  let reads = 0;
  const measured: IRig = { ...body, skeleton: { id: "hand", bones: [{
    bone: "rightThumbMetacarpal", parent: "rightHand", constraint: null,
    get rest() {
      ++reads;
      return Transform.of({ ...palm, x: -0.02, z: -0.02 }, rotation);
    },
  }] } };
  function close(role: keyof typeof frames) {
    const a = pump(role, 0.08, 1048576);
    return action(a.row.performer, ...a.parts, { type: "handClose", props: {
      side: "right", start: "meet", end: "next",
      target: { type: "site", site: "palmRight", entity: role === "first" ? "b" : "a" },
    } });
  }
  const placed = prepareGoals(snapshot(close("first"), close("second")), props,
    new Map([["a", measured], ["b", measured]]), [actor("a"), actor("b")], (id) => actor(id));
  assert.ok(placed.success);
  const turned = Q.rotateVector(Q.prepareAxisAngle(normal)(22.5), forward);
  for (const t of [3, 1, 1.5, 1]) {
    const a = read(placed.value.arms[0]!, t);
    const b = read(placed.value.arms[1]!, t);
    assert.ok(vclose(Q.rotateVector(a.rotation!, forward), turned, precision));
    assert.ok(vclose(Q.rotateVector(b.rotation!, forward), { ...turned, z: -turned.z }, precision));
    assert.ok(vclose(a.point, { ...zero, y: -palm.y }, precision));
    assert.ok(vclose(b.point, palm, precision));
  }
  assert.equal(reads, 2);
});

test("a stationary world palm frees only the unconstrained approach and departure", () => {
  for (const touch of [true, undefined] as const) {
    const result = prepare(action("a", { type: "reachArm", props: {
      side: "right", start: "start", back: "end",
      stages: [{ type: "goal", touch, start: "meet", end: "next",
        goal: { effector: right, align: "frame", target: { type: "world", transform: origin } } }],
    } }));
    assert.ok(result.success);
    const track = result.value.arms[0]!;
    assert.equal(track.freeArm?.fixed, touch ? undefined : true);
    for (const t of [2, 3, 1]) assert.deepEqual(read(track, t).point, { ...zero, y: -palm.y });
  }
});

test("a redirected reach turns off with the speed of the hand and arrives where the new one leads", () => {
  const reach = (place: Frame["position"], start: string): IHumanAction.Part => ({ type: "reachArm", props: {
    side: "right", start: "start", back: "end", stages: [{ type: "goal", start, end: "next",
      goal: { effector: right, align: "frame", target: { type: "world", transform: { position: place, rotation } } } }],
  } });
  const [near, far] = [{ x: 0, y: 0, z: 0.4 }, { x: 0.3, y: 0, z: 0.2 }];
  const whole = action("a", reach(near, "meet"));
  const source: IHumanAction = { ...whole, carry: { seconds: null, keep: [] },
    row: { ...whole.row, interval: { start: 0, end: 0.5 } } };
  function next(part: IHumanAction.Part | undefined): IHumanAction {
    const base = action("a", ...part ? [part] : []);
    return { ...base, row: { ...base.row, action: "turn", entry: 0.5, interval: { start: 0.5, end: 4 },
      instants: ["start", "early", "meet", "next", "end"].map((name, i) => ({ name, filmSecond: [0.5, 0.75, 1.5, 3, 4][i]! })) } };
  }
  const result = prepare(source, next(reach(far, "meet")));
  assert.ok(result.success, result.success ? undefined : JSON.stringify(result.refusals));
  const [first, second] = result.value.arms;
  assert.ok(first && second && first.end === 0.5 && second.start === 0.5);
  const at = (track: IGoalTrack, t: number): Frame["position"] => read(track, t).point;
  assert.ok(vclose(at(first, 0.5), at(second, 0.5), 1e-12));
  // Half of 0.4 m in half a second, and at its fastest: 0.4 * 15 / 8 m/s.
  const h = 1e-5;
  assert.ok(nclose(at(first, 0.5).z, 0.2, 1e-12));
  assert.ok(nclose((at(first, 0.5).z - at(first, 0.5 - h).z) / h, 0.75, 1e-3));
  assert.ok(nclose((at(second, 0.5 + h).z - at(second, 0.5).z) / h, 0.75, 1e-3));
  for (const t of [1.5, 3, 2]) assert.ok(vclose(at(second, t), { ...far, y: -palm.y }, 1e-12));
  // An arm that the next action leaves alone ends its movement, and a hand
  // cannot be there before the movement that it turns off is over.
  const alone = prepare(source, next(undefined));
  assert.ok(alone.success && alone.value.arms.length === 1 && alone.value.arms[0]!.end === 4);
  assert.ok(!prepare(source, next(reach(far, "early"))).success);
});

test("a declined handshake reaches the authored offer without claiming the responder's palm", () => {
  const roles = [{ name: "first", subject: "a", side: "right" }, { name: "second", subject: "b", side: "right" }] as const;
  const point = { x: 0.1, y: 1.1, z: 0.4 };
  function offer(touch: boolean) {
    return action("a", { type: "reachArm", props: {
      side: "right", back: "end", stages: [{ type: "goal", start: "meet", end: "release", ...(touch ? { touch: true } : {}),
        goal: { effector: right, align: "frame", target: {
          type: "meeting", role: "first", meeting: { kind: "handshake", roles,
            at: { type: "world", transform: { position: point, rotation } } },
        } } }],
    } });
  }
  const result = prepare(offer(false));
  assert.ok(result.success);
  assert.equal(result.value.arms.length, 1);
  const goal = read(result.value.arms[0]!, 1);
  const free = result.value.arms[0]!.freeArm;
  assert.ok(free && free.arrival === 1 && free.release === 2);
  assert.ok(!goal.touch && vclose(goal.point, { ...point, y: point.y - 0.04 }, precision));
  assert.ok(!prepare(offer(true)).success);
});

test("the first listed palm owns the tilted frame even when the second role binds first", () => {
  const point = { x: 2, y: 1.8, z: -1 };
  const q = Math.SQRT1_2;
  const a = five("a", { type: "world", transform: { position: point, rotation: { ...zero, x: q, w: q } } });
  const b = five("b", { type: "world", transform: { position: point, rotation: { ...zero, x: -q, w: -q } } });
  for (const pair of [[b, a], [a, b]]) {
    const result = prepare(...pair);
    assert.ok(result.success);
    assert.equal(result.value.arms.length, 2);
    for (const track of result.value.arms) {
      const goal = read(track, 1);
      const sign = track.performer === "a" ? 1 : -1;
      assert.ok(goal.rotation && goal.contact && goal.touch);
      assert.equal(goal.limits, undefined);
      assert.ok(vclose(goal.point, { ...point, z: point.z - sign * 0.04 }, precision));
      assert.ok(vclose(Q.rotateVector(goal.rotation, normal), { ...zero, z: sign }, precision));
      assert.ok(vclose(Q.rotateVector(goal.rotation, forward), { ...zero, y: -1 }, precision));
      assert.ok(vclose(read(track, 4).point, zero, precision));
      assert.ok(vclose(read(track, 1.5).point, goal.point, precision));
    }
  }
});

test("a toast opposes the measured lips while both glasses stay upright", () => {
  const roles = [{ name: "first", subject: "a", side: "right" }, { name: "second", subject: "b", side: "right" }] as const;
  const meeting = { kind: "toast", roles, at: { type: "world", transform: origin } } as const;
  const glasses: IRetainedProps = { declarations: [], sites: new Map() };
  const held: Reader.ICustody[] = [];
  const sites = new Map<string, Map<string, Frame>>();
  const glassRig: IRig = { ...body, sites: new Map([["gripRight", { bone: "rightHand", frame: origin }]]) };
  const cast: Rigs = new Map([["a", glassRig], ["b", glassRig]]);
  const actions = roles.map(({ name, subject }) => {
    const prop = "glass-" + subject;
    sites.set(prop, new Map([["rim", { position: { x: 0, y: 0.1, z: 0.03 }, rotation }]]));
    held.push({ carrier: subject, prop, interval: { start: 0, end: 4 }, moving: false,
      site: "gripRight", bone: "rightHand", frame: origin });
    return action(subject, { type: "reachArm", props: {
      side: "right", back: "end", stages: [{ type: "goal", start: "meet", end: "release", touch: true,
        goal: { effector: { type: "held", prop, site: "rim" }, align: "frame",
          target: { type: "meeting", role: name, meeting } } }],
    } });
  });
  const base = (id: string) => actor(id, { position: { ...zero, x: id === "a" ? -0.5 : 0.5 }, rotation });
  const preparePair = () => prepareGoals(snapshot(...actions), { ...glasses, sites }, cast,
    [base("a"), base("b")], base, held);
  const pair = preparePair();
  assert.ok(pair.success);
  for (const arm of pair.value.arms) for (const t of [1.75, 1, 1.5]) {
    const goal = read(arm, t);
    const sign = arm.performer === "a" ? 1 : -1;
    assert.ok(vclose(goal.point, { x: -sign * 0.03, y: -0.1, z: 0 }, precision));
    assert.ok(vclose(Q.rotateVector(goal.rotation!, normal), normal, precision));
    assert.ok(vclose(Q.rotateVector(goal.rotation!, forward), { ...zero, x: sign }, precision));
  }
  held.pop();
  assert.equal(preparePair().success, false);
});

test("a held round-rim toast keeps upright carry yaw without flipping when the wrist sits on the lip side", () => {
  const roles = [{ name: "first", subject: "a", side: "right" }, { name: "second", subject: "b", side: "right" }] as const;
  const meeting = { kind: "toast", roles, at: { type: "world", transform: origin } } as const;
  const glasses: IRetainedProps = { declarations: [], sites: new Map() };
  const held: Reader.ICustody[] = [];
  const sites = new Map<string, Map<string, Frame>>();
  const glassRig: IRig = { ...body, sites: new Map([["gripRight", { bone: "rightHand", frame: origin }]]) };
  const cast: Rigs = new Map([["a", glassRig], ["b", glassRig]]);
  // Simulate a vessel held with wrist on the +Z lip side (rotated 180 deg around Y from facing).
  const flippedGrip: Frame = { position: { x: 0, y: 0, z: 0.02 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
  const actions = roles.map(({ name, subject }) => {
    const prop = "wine-" + subject;
    sites.set(prop, new Map([["rim", { position: { x: 0, y: 0.1, z: 0.03 }, rotation }]]));
    held.push({ carrier: subject, prop, interval: { start: 0, end: 4 }, moving: false,
      site: "gripRight", bone: "rightHand", frame: flippedGrip });
    return action(subject, { type: "reachArm", props: {
      side: "right", back: "end", stages: [{ type: "goal", start: "meet", end: "release", touch: true,
        goal: { effector: { type: "held", prop, site: "rim" }, align: "frame",
          target: { type: "meeting", role: name, meeting } } }],
    } });
  });
  const base = (id: string) => actor(id, { position: { ...zero, x: id === "a" ? -0.5 : 0.5 }, rotation });
  const pair = prepareGoals(snapshot(...actions), { ...glasses, sites }, cast,
    [base("a"), base("b")], base, held);
  assert.ok(pair.success);
  for (const arm of pair.value.arms) {
    const goal = read(arm, 1);
    const sign = arm.performer === "a" ? 1 : -1;
    // Wrist stays on the holder's own side (no 180-deg flip) and the opposite rim meets the origin.
    assert.ok(vclose(goal.point, { x: -sign * 0.05, y: -0.1, z: 0 }, precision));
    assert.ok(vclose(Q.rotateVector(goal.rotation!, normal), normal, precision));
    assert.ok(vclose(Q.rotateVector(goal.rotation!, forward), { ...zero, x: sign }, precision));
  }
});

test("mimed toast, toastOfFour local role, and fistBump oppose fist knuckles with natural palm axes", () => {
  const fistRig: IRig = { ...body, sites: new Map([
    ["fistRight", { bone: "rightHand", frame: { position: { x: 0, y: 0.04, z: 0 }, rotation } }],
  ]) };
  const cast: Rigs = new Map([["a", fistRig], ["b", fistRig]]);
  const base = (id: string) => actor(id, { position: { ...zero, x: id === "a" ? -0.5 : 0.5 }, rotation });
  for (const [kind, roleNames] of [["toast", ["first", "second"]], ["toast", ["outer", "local"]], ["fistBump", ["first", "second"]]] as const) {
    const roles = [
      { name: roleNames[0], subject: "a", side: "right" as const },
      { name: roleNames[1], subject: "b", side: "right" as const },
    ];
    const meeting = {
      kind, roles, at: { type: "world" as const, transform: origin },
      placement: { roll: kind === "fistBump" ? ("down" as const) : ("medial" as const) },
    };
    const actions = roles.map(({ name, subject }) => action(subject, { type: "reachArm", props: {
      side: "right", back: "end", stages: [{ type: "goal", start: "meet", end: "release", touch: true,
        goal: { effector: { type: "hand", side: "right", surface: "fist" }, align: "frame",
          target: { type: "meeting", role: name, meeting } } }],
    } }));
    const res = prepareGoals(snapshot(...actions), props, cast, [base("a"), base("b")], base);
    assert.ok(res.success, `${kind} (${roleNames.join("/")}) should succeed`);
    for (const arm of res.value.arms) {
      const goal = read(arm, 1);
      const sign = arm.performer === "a" ? 1 : -1;
      assert.ok(vclose(goal.point, { x: -sign * 0.04, y: 0, z: 0 }, precision));
      assert.ok(vclose(Q.rotateVector(goal.rotation!, normal), { x: sign, y: 0, z: 0 }, precision));
      const palmDir = Q.rotateVector(goal.rotation!, forward);
      if (kind === "fistBump") assert.ok(vclose(palmDir, { x: 0, y: -1, z: 0 }, precision));
      else assert.ok(Math.abs(palmDir.y) < precision && Math.abs(palmDir.z) > 1 - precision);
    }
  }
});

test("repeated high fives read the first role's root and selected measure at each meeting", () => {
  const at: Target = { type: "proportional", of: { type: "root" }, y: { shares: { eyeHeight: 1 } } };
  const a = five("a", at);
  const b = five("b", at);
  function repeat({ parts, row }: IHumanAction): IHumanAction {
    return { parts, row: { ...row, entry: 4, interval: { start: 4, end: 8 },
      instants: row.instants.map(({ name, filmSecond }) => ({ name, filmSecond: 4 + filmSecond })) } };
  }
  const first: IRig = { ...body, measures: new Map([["eyeHeight", 1.6]]) };
  const selected: Rigs = new Map([["a", first], ["b", body]]);
  const repeated = snapshot(b, a, repeat(b), repeat(a));
  const result = prepareGoals({ ...repeated, timing: { ...repeated.timing, interval: { start: 0, end: 8 } } },
    props, selected, [actor("a"), actor("b")], (id, instant) => actor(id,
      { position: { ...zero, x: id === "a" ? instant.filmSecond : -instant.filmSecond }, rotation }));
  assert.ok(result.success);
  assert.equal(result.value.arms.length, 4);
  for (const track of result.value.arms) {
    const meet = track.start + 1;
    const height = track.performer === "a" ? 1.56 : 1.64;
    assert.ok(vclose(read(track, meet).point, { x: meet, y: height, z: 0 }, precision));
  }
  assert.ok(!prepare(b, a).success);
});

test("a missing role, a mismatched release or an unavailable contact frame refuses the pair", () => {
  const at = { type: "world", transform: origin } as const;
  for (const result of [
    prepare(five("a", at)), prepare(five("a", at), five("b", at, "next")),
    prepare(five("a"), five("b")), prepare(five("a", at), five("b", { type: "world",
      transform: { position: forward, rotation } })),
    prepare(five("a", { type: "world", transform: { position: zero, rotation: { ...rotation, w: 2 } } })),
  ]) {
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.producer, "motion.meeting");
  }
});

test("a moving carrier transforms the point, bend and orientation but leaves wrist constraints local", () => {
  const part: Limb = { type: "limb", props: { limb: "rightArm", start: "start", end: "end",
    on: { type: "offset", of: { type: "root" }, transform: { position: forward, rotation } },
    goal: { point: normal, bend: forward, rotation, contact: palm, limits: [{ contact: forward, bound: 0.02 }] } } };
  const result = prepare(action("a", part));
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  const goal = read(track, 2, actor("a", { position: { ...zero, x: 2 }, rotation: { ...zero, x: 1, w: 0 } }));
  assert.ok(vclose(goal.point, { x: 2, y: -1, z: -1 }, precision));
  assert.ok(vclose(goal.bend, { x: 2, y: 0, z: -2 }, precision));
  assert.ok(goal.rotation && vclose(Q.rotateVector(goal.rotation, normal), { ...zero, y: -1 }, precision));
  assert.ok(goal.contact && vclose(goal.contact, palm, precision));
  assert.ok(goal.limits && vclose(goal.limits[0]!.contact, forward, precision));
  assert.ok(vclose(read(track, 0).point, { x: 0, y: 1, z: 1 }, precision));
});

test("a shared hold admits its unique common choice and refuses unsupported constraints", () => {
  const nominal = { point: zero, bend: normal };
  const chosen = { point: forward, bend: normal };
  function limb(goals: Limb.IAlternatives["goals"]): Limb {
    return { type: "limb", props: { start: "start", end: "end", limb: "rightArm", goal: nominal,
      alternatives: { group: "bar", goals } } };
  }
  const a = action("a", limb({ top: nominal, edge: chosen }));
  const b = action("b", limb({ edge: chosen, bottom: nominal }));
  const result = prepare(a, b);
  assert.ok(result.success);
  for (const track of result.value.arms) assert.ok(vclose(read(track, 1).point, forward, precision));
  assert.ok(!prepare(a, action("b", limb({ bottom: nominal }))).success);
  assert.ok(!prepare(a).success);
  for (const goal of [{ ...chosen, clear: ["b"] }, { ...chosen, restsOwn: ["chest"] as const },
    { ...chosen, supports: [{ type: "root" as const }] }])
    assert.ok(!prepare(action("a", limb({ edge: goal }))).success);
});

test("a frozen hand destination is read once at arrival and retains its timed return", () => {
  const part: IHumanAction.Part = { type: "reachArm", props: {
    side: "right", back: "end", stages: [{ type: "goal", start: "meet", end: "release",
      goal: { effector: right, target: { type: "site", entity: "b", site: "sternum" },
        track: "frozen", tolerance: { position: { type: "ball", radius: 0.003 } } } }],
  } };
  const a = action("a", part);
  const reads: number[] = [];
  const result = prepareGoals(snapshot(a), props, rigs, [actor("a"), actor("b")], (id, instant) => {
    if (id === "b") reads.push(instant.filmSecond);
    return id === "b" ? actor(id, { position: { ...zero, x: instant.filmSecond }, rotation }) : actor(id);
  });
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  for (const time of [1.8, 1, 2, 1.1]) {
    const goal = read(track, time);
    assert.ok(vclose(goal.point, { x: 1, y: 0.04, z: 1 }, precision));
    assert.ok(goal.limits && nclose(goal.limits[0]!.bound, 0.003, precision));
  }
  // three.js 7817146 test/unit/src/math/MathUtils.tests.js:90-100, quarter and midpoint.
  assert.ok(nclose(read(track, 0.25).point.x, 0.103515625, precision));
  assert.ok(nclose(read(track, 3).point.x, 0.5, precision));
  assert.ok(vclose(read(track, 4).point, zero, precision));
  assert.deepEqual(reads, [1]);
  assert.deepEqual(goalSites([a], "a"), ["palmRight"]);
  assert.deepEqual(goalSites([a], "b"), ["sternum"]);
  const absent = prepareGoals(snapshot(a), props, new Map(), [actor("a"), actor("b")], (id) => actor(id));
  assert.ok(!absent.success);
  assert.equal(absent.errors[0]?.kind, "reference");
});

test("a live reach leaves its partner at release and joins the next goal without reading a later partner", () => {
  const a = action("a", { type: "reachArm", props: {
    side: "right", stages: [
      { type: "goal", start: "meet", end: "release", touch: true,
        goal: { effector: right, target: { type: "site", entity: "b", site: "sternum" }, track: "live", delay: 0.25 } },
      { type: "goal", start: "next", goal: { effector: right, target: { type: "world", transform: origin } } },
    ],
  } });
  const reads: number[] = [];
  const result = prepareGoals(snapshot(a), props, rigs, [actor("a"), actor("b")], (id, instant) => {
    if (id === "b") reads.push(instant.filmSecond);
    return actor(id, { position: { ...zero, x: instant.filmSecond }, rotation });
  });
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  assert.ok(nclose(read(track, 2.5).point.x, 1, precision));
  assert.ok(nclose(read(track, 2).point.x, 2, precision));
  assert.ok(nclose(read(track, 1.75).point.x, 1.75, precision));
  assert.ok(nclose(read(track, 0.5).point.x, 0.125, precision));
  assert.ok(nclose(read(track, 1).point.x, 1, precision));
  assert.ok(nclose(read(track, 2.5).point.x, 1, precision));
  assert.deepEqual(reads, [2, 1.75, 0.25, 1]);
});

test("a lead palm follows the named partner during the declared bearing interval", () => {
  const a = action("a", { type: "meetingLink", props: {
    start: "meet", end: "release", role: "lead", partner: "b",
    holds: [{ kind: "bear", effector: right, on: { type: "site", site: "sternum" } }],
  } });
  const result = prepareGoals(snapshot(a), props, rigs, [actor("a"), actor("b")], (id, instant) =>
    actor(id, { position: { ...zero, x: instant.filmSecond }, rotation }));
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  // The way there takes the phase before the touch, and the way back the one after it.
  assert.equal(track.start, 0);
  assert.equal(track.end, 3);
  for (const t of [1.5, 1, 1.25]) {
    const goal = read(track, t);
    assert.ok(vclose(goal.point, { x: t, y: 0.04, z: 1 }, precision));
    assert.ok(goal.rotation && vclose(Q.rotateVector(goal.rotation, normal), { ...zero, y: -1 }, precision));
  }
  assert.deepEqual(goalSites([a], "b"), ["sternum"]);
});

test("an unsettled hand cannot use its own palm as an independent carrier", () => {
  const a = action("a", { type: "limb", props: {
    limb: "rightArm", start: "start", end: "end", on: { type: "site", site: "palmRight" },
    goal: { point: zero, bend: normal },
  } });
  const result = prepare(a);
  assert.ok(result.success);
  const attempt = result.value.arms[0]!.at({ filmSecond: 1 }, actor("a"));
  assert.ok(!attempt.success);
  assert.equal(attempt.errors[0]?.kind, "service");
});

test("the same carrier can be used after the other limb writer releases it", () => {
  const a = action("a", { type: "limb", props: {
    limb: "rightArm", start: "start", end: "end", on: { type: "site", entity: "b", site: "palmRight" },
    goal: { point: zero, bend: normal },
  } });
  const b = action("b", { type: "limb", props: {
    limb: "rightArm", start: "meet", end: "release", on: { type: "root" },
    goal: { point: forward, bend: normal },
  } });
  const result = prepare(a, b);
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  assert.ok(vclose(read(track, 2).point, palm, precision));
  assert.ok(!track.at({ filmSecond: 2, side: "left" }, actor("a")).success);
  assert.ok(vclose(read(track, 0.5).point, palm, precision));
});

test("a moving prop supplies its own oriented site at the requested side of a cut", () => {
  const a = action("a", { type: "limb", props: {
    limb: "leftLeg", start: "start", end: "end", on: { type: "site", entity: "pedal", site: "pad" },
    goal: { point: forward, bend: normal },
  } });
  const moving: IRetainedProps = {
    declarations: [{ id: "pedal", frame: origin, points: {} }], sites: new Map(),
    carrier(id, name, instant) {
      if (id !== "pedal" || name !== "pad") return undefined;
      return { position: { ...zero, y: instant.filmSecond }, rotation: instant.side === "left"
        ? rotation : { ...zero, y: 1, w: 0 } };
    },
  };
  const result = prepareGoals(snapshot(a), moving, rigs, [actor("a")], (id) => actor(id));
  assert.ok(result.success);
  const track = result.value.arms[0]!;
  const incoming = track.at({ filmSecond: 2, side: "left" }, actor("a"));
  assert.ok(incoming.success && incoming.value);
  assert.ok(vclose(incoming.value.point, { x: 0, y: 2, z: 1 }, precision));
  assert.ok(vclose(read(track, 2).point, { x: 0, y: 2, z: -1 }, precision));
});

test("a sourced touch distance and the requested ball constrain the same palm independently of wrist reach", () => {
  function constrained(radius: number, value: number, unit: "m" | "s" = "m") {
    const a = action("a", { type: "reachArm", props: { side: "right", stages: [{
      type: "goal", touch: true, start: "meet", goal: { effector: right, target: { type: "world", transform: origin },
        tolerance: { position: { type: "ball", radius } } },
    }] } });
    return prepare({ ...a, row: { ...a.row, defaults: [{
      key: "contact.touch", source: { type: "derived", formula: "fixture instrument resolution", from: [] },
      unit, value, overridden: false,
    }] } });
  }
  for (const [radius, bound] of [[0.005, 0.008], [0.008, 0.005]] as const) {
    const result = constrained(radius, bound);
    assert.ok(result.success);
    const goal = read(result.value.arms[0]!, 1);
    assert.equal(goal.reach, "exact");
    assert.equal(goal.limits?.length, 1);
    assert.ok(goal.limits && nclose(goal.limits[0]!.bound, 0.005, precision));
  }
  for (const invalid of [-1, Infinity, NaN]) {
    assert.ok(!constrained(invalid, 0.002).success);
    assert.ok(!constrained(0.002, invalid).success);
  }
  assert.ok(!constrained(0.001, 1, "s").success);
});

test("a pole can project a driven shoulder origin without reading its unsettled axes or elbow", () => {
  const bones = actor("a").bones!.slice();
  bones[Index.rightUpperArm] = { bone: "rightUpperArm", worldPosition: forward,
    worldRotation: rotation, localRotation: rotation };
  const owner = { ...actor("a"), bones };
  const window = [{ start: 0, end: 2 }];
  const context = {
    actors: new Set(["a"]), rigs, props, terminal: 2, base: () => owner, declarations: new Map(),
    driven: new Map([["a", new Map([["rightUpperArm", window], ["rightLowerArm", window]])]]),
  };
  const read = (target: Target) => goalFrame(context, target, { filmSecond: 1 }, owner);
  const shoulder = { type: "link", link: "rightUpperArm" } as const;
  const pole = { type: "proportional", of: { type: "root" }, z: { from: shoulder } } as const;
  const result = read(pole);
  assert.ok(result.success && vclose(result.value.position, forward, precision));
  assert.ok(!read(shoulder).success);
  assert.ok(!read({ ...pole, z: { from: { type: "link", link: "rightLowerArm" } } }).success);
});

test("a nested partner link moves the wrist and requests a joint without a material site", () => {
  const a = action("a", { type: "limb", props: {
    limb: "rightArm", start: "start", end: "end", on: {
      type: "offset", of: { type: "link", entity: "b", link: "chest" },
      transform: { position: forward, rotation },
    }, goal: { point: normal, bend: zero },
  } });
  const result = prepareGoals(snapshot(a), props, rigs, [actor("a"), actor("b")], (id, instant) =>
    actor(id, { position: { ...zero, x: instant.filmSecond }, rotation }));
  assert.ok(result.success);
  assert.ok(vclose(read(result.value.arms[0]!, 1.5).point, { x: 1.5, y: 1, z: 1 }, precision));
  assert.deepEqual(goalLinks([a], "b"), ["chest"]);
  assert.deepEqual(goalSites([a], "b"), []);
});

test("retain the contacted partner site and check the hand that must hold the tool", () => {
  const tap = action("a", { type: "handSequence", props: { side: "right", keys: [
    { time: "meet", digits: [{ type: "contact", digit: "thumbPad",
      target: { type: "site", entity: "b", site: "sternum" } }] },
  ] } });
  assert.deepEqual(goalSites([tap], "b"), ["sternum"]);
  assert.deepEqual(goalSites([tap], "a"), []);
  const missing = prepare(action("a", { type: "handSequence", props: { side: "left", prop: "tool",
    keys: [{ time: "meet", digits: [{ type: "pose", digit: "thumb", flexion: [0, 0, 0] }] }] } }));
  assert.equal(missing.success, false);
});

test("a hand on its own body bends at the given elbow and refuses by name what no law reads", () => {
  type Grip = Extract<IHumanAction.Part, { type: "gripOn" }>["props"];
  const hold = (change: Partial<Grip>) => prepare(action("a", { type: "gripOn", props: {
    side: "right", start: "start", time: "meet", release: "next", back: "end",
    target: { type: "site", site: "sternum" }, ...change,
  } }));
  const pole = { ...zero, x: -1 };
  const plain = hold({});
  assert.ok(plain.success, plain.success ? undefined : JSON.stringify(plain.errors));
  const bent = hold({ elbow: { type: "pole", target: { type: "world", transform: { position: pole, rotation } } } });
  assert.ok(bent.success, bent.success ? undefined : JSON.stringify(bent.errors));
  assert.deepEqual(read(bent.value.arms[0]!, 2).bend, pole);
  assert.deepEqual(read(plain.value.arms[0]!, 2).point, read(bent.value.arms[0]!, 2).point);
  for (const [field, change] of [
    ["grip", { grip: "precision" }], ["along", { along: 0.25 }], ["digits", { digits: { open: "closure" } }],
    ["recourse", { recourse: ["lean"] }], ["arrive", { arrive: "moving" }],
  ] as const) {
    const refused = hold(change);
    assert.ok(!refused.success && refused.errors[0]!.value === field, field);
  }
});

test("one run names every refused action, and a refused side of a meeting takes the other one along", () => {
  type Grip = Extract<IHumanAction.Part, { type: "gripOn" }>["props"];
  const hold = (change: Partial<Grip>): IHumanAction.Part => ({ type: "gripOn", props: {
    side: "left", start: "start", time: "meet", release: "next", back: "end",
    target: { type: "site", site: "sternum" }, ...change,
  } });
  const apart = prepare(action("a", hold({ grip: "precision" })), action("b", hold({ along: 0.25 })));
  assert.ok(!apart.success);
  assert.deepEqual(apart.refusals.map(({ performer, action, entry, errors }) => [performer, action, entry, errors.map(({ value }) => value)]),
    [["a", "offer", 0, ["grip"]], ["b", "offer", 0, ["along"]]]);
  assert.deepEqual(apart.errors.map(({ value }) => value), ["grip", "along"]);

  const at = { type: "world", transform: origin } as const;
  const first = five("a", at);
  const together = prepare(action("a", ...first.parts, hold({ grip: "precision" })), five("b", at));
  assert.ok(!together.success);
  assert.deepEqual(together.refusals.map(({ performer }) => performer), ["a", "b"]);
  assert.deepEqual(together.errors.map(({ value }) => value), ["grip"], "both sides share one finding");
});

test("mutual palm gripOn meets at one moving clasp point with opposed palm normals", () => {
  const skeleton = {
    id: "clasp",
    bones: [
      { bone: "chest" as const, parent: null, rest: Transform.identity(), constraint: null },
      { bone: "rightShoulder" as const, parent: "chest" as const, rest: Transform.identity(),
        constraint: { flexion: { min: -10, max: 20 }, abduction: null, twist: null } },
      { bone: "rightUpperArm" as const, parent: "rightShoulder" as const,
        rest: Transform.of({ x: -0.2, y: 1.4, z: 0 }, rotation), constraint: null },
      { bone: "rightLowerArm" as const, parent: "rightUpperArm" as const,
        rest: Transform.of({ x: -0.2, y: 1.1, z: 0 }, rotation), constraint: null },
      { bone: "rightHand" as const, parent: "rightLowerArm" as const,
        rest: Transform.of({ x: -0.2, y: 0.85, z: 0 }, rotation), constraint: null },
      { bone: "rightThumbMetacarpal" as const, parent: "rightHand" as const,
        rest: Transform.of({ x: -0.02, y: 0.04, z: 0 }, rotation),
        constraint: { flexion: { min: -25, max: 35 }, abduction: null, twist: null } },
    ],
  };
  const bones: IAutoMovieResolvedBone[] = [];
  for (const item of skeleton.bones)
    bones[Index[item.bone]] = { bone: item.bone, worldPosition: item.rest.translation,
      localRotation: rotation, worldRotation: rotation };
  const claspRig: IRig = {
    human: true,
    skeleton,
    parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent] as const)),
    sites: new Map([["palmRight", { bone: "rightHand", frame: { position: palm, rotation } }]]),
    resolve: () => bones,
  };
  const claspRigs: Rigs = new Map([["a", claspRig], ["b", claspRig]]);
  function subject(id: string, y: number, z: number): Reader.ISubject {
    return { ...actor(id, { position: { x: 0, y, z }, rotation }), bones };
  }
  function grip(performer: string, partner: string): IHumanAction {
    return action(performer, { type: "gripOn", props: {
      side: "right", start: "start", time: "meet", release: "next", back: "end",
      target: { type: "site", entity: partner, site: "palmRight" },
    } });
  }
  const base = (id: string, instant: Reader.IInstant) =>
    id === "a" ? subject(id, 0, 0) : subject(id, 0.2 * instant.filmSecond - 0.6, 0.7);
  const result = prepareGoals(snapshot(grip("a", "b"), grip("b", "a")), props, claspRigs,
    [subject("a", 0, 0), subject("b", -0.6, 0.7)], base);
  assert.ok(result.success);
  assert.equal(result.value.arms.length, 2);
  assert.equal(result.value.contacts?.length, 2);
  const [armA, armB] = result.value.arms;
  for (const t of [3, 1, 2, 1.5, 2]) {
    const a = read(armA!, t, base("a", { filmSecond: t }));
    const b = read(armB!, t, base("b", { filmSecond: t }));
    const palmA = {
      position: {
        x: a.point.x + Q.rotateVector(a.rotation!, palm).x,
        y: a.point.y + Q.rotateVector(a.rotation!, palm).y,
        z: a.point.z + Q.rotateVector(a.rotation!, palm).z,
      },
      normal: Q.rotateVector(a.rotation!, normal),
    };
    const palmB = {
      position: {
        x: b.point.x + Q.rotateVector(b.rotation!, palm).x,
        y: b.point.y + Q.rotateVector(b.rotation!, palm).y,
        z: b.point.z + Q.rotateVector(b.rotation!, palm).z,
      },
      normal: Q.rotateVector(b.rotation!, normal),
    };
    assert.ok(vclose(palmA.position, palmB.position, 1e-12));
    assert.ok(vclose(palmA.normal, { x: -palmB.normal.x, y: -palmB.normal.y, z: -palmB.normal.z }, 1e-12));
  }
  // Each hand holds to the other one, and one shared turn opens the clasp alike
  // for both.
  const onA = armA!.terms!({ filmSecond: 1.5 })!;
  const onB = armB!.terms!({ filmSecond: 1.5 })!;
  assert.deepEqual([onA.on, onB.on], [{ performer: "b", bone: "rightHand" }, { performer: "a", bone: "rightHand" }]);
  assert.deepEqual(onA.free.map(({ id, share }) => [id, share]), onB.free.map(({ id, share }) => [id, share]));
  assert.equal(armA!.terms!({ filmSecond: 0.5 })!.on, null);
  assert.equal(read(armA!, 0.5, base("a", { filmSecond: 0.5 })).reach, "along");
});

test("unplaced highFive, fistBump and handshake meetings resolve from measured arm spans and refuse coincident participants", () => {
  const skeleton: IAutoMovieSkeleton = { id: "meet", bones: [
    { bone: "hips", parent: null, constraint: null, rest: { ...Transform.identity(), translation: { x: 0, y: 0.9, z: 0 } } },
    { bone: "head", parent: "hips", constraint: null, rest: { ...Transform.identity(), translation: { x: 0, y: 1.6, z: 0 } } },
    { bone: "rightUpperArm", parent: "hips", constraint: null, rest: { ...Transform.identity(), translation: { x: -0.18, y: 1.4, z: 0 } } },
    { bone: "rightLowerArm", parent: "rightUpperArm", constraint: null, rest: { ...Transform.identity(), translation: { x: -0.18, y: 1.1, z: 0 } } },
    { bone: "rightHand", parent: "rightLowerArm", constraint: null, rest: { ...Transform.identity(), translation: { x: -0.18, y: 0.85, z: 0 } } },
  ] };
  const bones: IAutoMovieResolvedBone[] = [];
  for (const item of skeleton.bones)
    bones[Index[item.bone]] = { bone: item.bone, worldPosition: item.rest.translation,
      localRotation: rotation, worldRotation: rotation };
  const meetRig: IRig = {
    skeleton,
    parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent] as const)),
    sites: new Map([
      ["palmRight", { bone: "rightHand", frame: { position: palm, rotation } }],
      ["fistRight", { bone: "rightHand", frame: { position: palm, rotation } }],
    ]),
  };
  const meetRigs: Rigs = new Map([["a", meetRig], ["b", meetRig]]);
  const yaw180 = { x: 0, y: 1, z: 0, w: 0 };
  const facing = (id: string) => ({
    ...actor(id, id === "a" ? origin : { position: { x: 0, y: 0, z: 0.6 }, rotation: yaw180 }),
    bones,
  });
  for (const [kind, surface, placement] of [
    ["highFive", "palm", { height: "eye", facing: "partner" }],
    ["fistBump", "fist", { height: "chest", facing: "up", roll: "down" }],
    ["handshake", "palm", { height: "waist", facing: "medial" }],
    ["lowFive", "palm", { height: "hip", facing: "up" }],
  ] as const) {
    const meeting = {
      kind,
      placement,
      roles: [
        { name: "initiator", subject: "a", side: "right" as const },
        { name: "responder", subject: "b", side: "right" as const },
      ],
    };
    const reach = (performer: string, role: string, share: typeof meeting | Omit<typeof meeting, "placement"> = meeting) => action(performer, {
      type: "reachArm",
      props: {
        side: "right", back: "end",
        stages: [{
          type: "goal", start: "meet", end: "release", touch: true,
          goal: {
            effector: { type: "hand", side: "right", surface },
            target: { type: "meeting", meeting: share, role },
            align: "frame",
          },
        }],
      },
    });
    const ok = prepareGoals(snapshot(reach("a", "initiator"), reach("b", "responder")),
      props, meetRigs, [facing("a"), facing("b")], facing);
    assert.ok(ok.success, ok.success ? undefined : JSON.stringify(ok.errors));
    assert.equal(ok.value.arms.length, 2);
    // Negative control: omitting both `at` and `placement` is refused without engine name hardcoding.
    const unplaced = { kind, roles: meeting.roles };
    assert.equal(prepareGoals(snapshot(reach("a", "initiator", unplaced), reach("b", "responder", unplaced)),
      props, meetRigs, [facing("a"), facing("b")], facing).success, false);
    // Negative control: coincident participants have no horizontal pair line.
    const sameSpot = (id: string) => ({ ...actor(id, origin), bones });
    assert.equal(prepareGoals(snapshot(reach("a", "initiator"), reach("b", "responder")),
      props, meetRigs, [sameSpot("a"), sameSpot("b")], sameSpot).success, false);
  }
  // Two bodies at different heights meet at the mean of the height read on each.
  // Whether they stoop or step for it is no matter of the reference.
  const elevated = (id: string) => ({
    ...actor(id, id === "a" ? { position: { x: 0, y: 0.5, z: 0 }, rotation } : { position: { x: 0, y: 0, z: 0.6 }, rotation: yaw180 }),
    bones,
  });
  const lowMeet = {
    kind: "lowFive" as const,
    placement: { height: "floor" as const, facing: "up" as const },
    roles: [
      { name: "initiator", subject: "a", side: "right" as const },
      { name: "responder", subject: "b", side: "right" as const },
    ],
  };
  const lowReach = (performer: string, role: string) => action(performer, {
    type: "reachArm",
    props: {
      side: "right", back: "end",
      stages: [{
        type: "goal", start: "meet", end: "release", touch: true,
        goal: { effector: right, target: { type: "meeting", meeting: lowMeet, role }, align: "frame" },
      }],
    },
  });
  const uneven = prepareGoals(snapshot(lowReach("a", "initiator"), lowReach("b", "responder")),
    props, meetRigs, [elevated("a"), elevated("b")], elevated);
  assert.ok(uneven.success);
  for (const arm of uneven.value.arms) {
    const goal = read(arm, 1, elevated(arm.performer));
    assert.ok(nclose(goal.point.y + Q.rotateVector(goal.rotation!, palm).y, 0.25, precision));
  }
});

test("sphere and slab contact freedoms admit valid normals and reject invalid normals or bounds", () => {
  const withFreedom = (freedom: NonNullable<Extract<IHumanAction.Part, { type: "reachArm" }>["props"]["stages"][number] & { type: "goal" }>["goal"]["freedom"]) =>
    action("a", {
      type: "reachArm",
      props: {
        side: "right", back: "end",
        stages: [{
          type: "goal", start: "meet", end: "release",
          goal: {
            effector: right,
            target: { type: "world", transform: origin },
            align: "frame",
            freedom,
          },
        }],
      },
    });
  assert.ok(prepare(withFreedom({ type: "sphere", normal })).success);
  assert.ok(prepare(withFreedom({ type: "slab", normal, turn: { from: -45, to: 45 }, bias: 10 })).success);
  assert.equal(prepare(withFreedom({ type: "sphere", normal: zero })).success, false);
  assert.equal(prepare(withFreedom({ type: "slab", normal, turn: { from: 30, to: -30 } })).success, false);
  assert.equal(prepare(withFreedom({ type: "slab", normal, turn: { from: -10, to: 10 }, bias: 20 })).success, false);
});

test("a standalone repeated of stroke between two hand targets builds a live arm track and refuses zero cycles", () => {
  const fromGoal = { effector: right, target: { type: "world", transform: { position: { x: 0, y: 0.2, z: 0.5 }, rotation } }, align: "frame" } as const;
  const toGoal = { effector: right, target: { type: "world", transform: { position: { x: 0, y: 0, z: 0.5 }, rotation } }, align: "contact" } as const;
  const pat = action("a", {
    type: "of",
    props: { start: "start", end: "release", count: 2, stroke: { type: "between", from: fromGoal, to: toGoal } },
  });
  const ok = prepare(pat);
  assert.ok(ok.success, ok.success ? undefined : JSON.stringify(ok.errors));
  assert.equal(ok.value.consumed.size, 1);
  assert.equal(ok.value.arms.length, 1);
  const track = ok.value.arms[0]!;
  // At t=0 (start) hand is at fromGoal (y = 0.2 + 0.04 = 0.24); at t=0.5 (half first cycle) it reaches toGoal (y = 0 - 0.04 = -0.04).
  assert.ok(nclose(read(track, 0).point.y, 0.16, precision));
  assert.ok(nclose(read(track, 0.5).point.y, 0.04, precision));
  const invalid = action("a", {
    type: "of",
    props: { start: "start", end: "release", count: 0, stroke: { type: "between", from: fromGoal, to: toGoal } },
  });
  assert.equal(prepare(invalid).success, false);
});

test("round vessel rim toast keeps each holder's gripping wrist on their own side across arbitrary carry yaws", () => {
  const gripRight: Frame = { position: { x: 0, y: 0, z: 0.08 }, rotation };
  const toastRig: IRig = {
    ...body,
    sites: new Map([
      ["palmRight", { bone: "rightHand", frame: { position: palm, rotation } }],
      ["gripRight", { bone: "rightHand", frame: gripRight }],
    ]),
  };
  const toastRigs: Rigs = new Map([["a", toastRig], ["b", toastRig]]);
  const lip: Frame = { position: { x: 0, y: 0.2, z: 0.04 }, rotation };
  const meetAt: Frame = { position: { x: 0, y: 1.3, z: 0.5 }, rotation };
  const meeting = {
    kind: "toast" as const,
    at: { type: "world" as const, transform: meetAt },
    roles: [
      { name: "first", subject: "a", side: "right" as const },
      { name: "second", subject: "b", side: "right" as const },
    ],
  };
  const roundProps: IRetainedProps = {
    declarations: [
      { id: "g1", frame: origin, points: {} },
      { id: "g2", frame: origin, points: {} },
    ],
    sites: new Map([
      ["g1", new Map([["lip", lip]])],
      ["g2", new Map([["lip", lip]])],
    ]),
    participants: new Map([
      ["g1", { subject: "g1", frame: origin, points: {}, affordances: [{
        id: "stem", kind: "handle", symmetry: "round", grip: "precision", extent: null, frame: Transform.identity(),
      }] }],
      ["g2", { subject: "g2", frame: origin, points: {}, affordances: [{
        id: "stem", kind: "handle", symmetry: "round", grip: "precision", extent: null, frame: Transform.identity(),
      }] }],
    ]),
  };
  const base = (id: string) => actor(id, id === "a" ? origin : { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 1, z: 0, w: 0 } });
  const reachToast = (performer: string, role: string, prop: string) => action(performer, {
    type: "reachArm",
    props: {
      side: "right", back: "end",
      stages: [{
        type: "goal", start: "meet", end: "release", touch: true,
        goal: {
          effector: { type: "held", prop, site: "lip" },
          target: { type: "meeting", meeting, role },
          align: "frame",
        },
      }],
    },
  });
  for (const yaw of [0, 45, 90, 135, 180, -90]) {
    const holdRot = Q.prepareAxisAngle(normal)(yaw);
    const custody: Reader.ICustody[] = [
      { prop: "g1", carrier: "a", site: "gripRight", bone: "rightHand", moving: false,
        frame: { position: zero, rotation: holdRot }, interval: { start: 0, end: 4 } },
      { prop: "g2", carrier: "b", site: "gripRight", bone: "rightHand", moving: false,
        frame: { position: zero, rotation: holdRot }, interval: { start: 0, end: 4 } },
    ];
    const result = prepareGoals(
      snapshot(reachToast("a", "first", "g1"), reachToast("b", "second", "g2")),
      roundProps, toastRigs, [base("a"), base("b")], base, custody,
    );
    assert.ok(result.success, `yaw=${yaw} failed: ${result.success ? "" : JSON.stringify(result.errors)}`);
    const goalA = read(result.value.arms[0]!, 1, base("a"));
    const goalB = read(result.value.arms[1]!, 1, base("b"));
    // Holder a sits at z=0 facing +Z toward meetAt (z=0.5): wrist stays on a's side (z < 0.5).
    assert.ok(goalA.point.z < meetAt.position.z - 0.05, `yaw=${yaw} wristA.z=${goalA.point.z}`);
    // Holder b sits at z=1 facing -Z toward meetAt (z=0.5): wrist stays on b's side (z > 0.5).
    assert.ok(goalB.point.z > meetAt.position.z + 0.05, `yaw=${yaw} wristB.z=${goalB.point.z}`);
  }
});

test("non-touch multi-stage reaches chain free slab spin smoothly across consecutive stages", () => {
  const slabTarget = (x: number) => ({
    effector: right,
    align: "frame" as const,
    target: { type: "world" as const, transform: { position: { x, y: 0, z: 0.4 }, rotation } },
    freedom: { type: "slab" as const, normal: { x: 0, y: 1, z: 0 } },
  });
  const multi = action("a", {
    type: "reachArm",
    props: {
      side: "right",
      back: "end",
      stages: [
        { type: "goal", start: "meet", end: "meet", goal: slabTarget(-0.1) },
        { type: "goal", start: "release", end: "next", goal: slabTarget(0.1) },
      ],
    },
  });
  const result = prepare(multi);
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const atFirst = read(result.value.arms[0]!, 1);
  const atSecond = read(result.value.arms[0]!, 2);
  assert.ok(vclose(atFirst.point, { x: -0.1, y: -0.04, z: 0.4 }, precision));
  assert.ok(vclose(atSecond.point, { x: 0.1, y: -0.04, z: 0.4 }, precision));
});
