import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes as Axes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame as Rest } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieMotionHumanWeapon as Weapon,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { mergeGrips } from "../human-action/mergeGrips";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { initialCustody } from "../performance/initialCustody";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IRig } from "../performance/retainedRigs";
import { prepareStrike } from "./prepareStrike";

const zero: Vector = { x: 0, y: 0, z: 0 };
const up: Vector = { ...zero, y: 1 };
const down: Vector = { ...zero, y: -1 };
const forward: Vector = { ...zero, z: 1 };
const origin: Frame = { position: zero, rotation: { ...zero, w: 1 } };
const mark: Frame = { ...origin, position: down };
const interval = { start: 0, end: 4 };
// Roundoff for metre-scale products, Drake a09e1934 math/test/rigid_transform_test.cc:462-472.
const precision: number = 32 * Number.EPSILON;
const row: Reader.IAction = {
  performer: "actor", action: "blow", program: "strike", role: null, overlay: null,
  occurrence: { root: "strike", path: ["blow"], iterations: [0] }, interval,
  entry: 0, entryBase: "standing", exitBase: "standing", defaults: [], variations: [],
  instants: ["start", "wind", "hit", "turn", "back"].map((name, filmSecond) => ({ name, filmSecond })),
  events: [], decisive: 2, requested: undefined,
};
const tool: IHumanAction.Part = {
  type: "custodyTool", props: { prop: "blade", tip: "point", from: "grip" },
};

function actor(): Reader.ISubject {
  const bones: IAutoMovieResolvedBone[] = [];
  for (const bone of ["rightHand", "rightLowerArm", "leftFoot", "leftLowerLeg"] as const)
    bones[Index[bone]] = { bone, worldPosition: bone.includes("Lower") ? up : zero,
      localRotation: origin.rotation, worldRotation: origin.rotation };
  return { id: "actor", root: origin, bones, motion: null, placement: null, frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [] };
}

function context(): IGoalContext {
  const rig: IRig = {
    parents: new Map([["rightHand", "rightLowerArm"], ["leftFoot", "leftLowerLeg"]]),
    sites: new Map([
      ["gripRight", { bone: "rightHand", frame: origin }],
      ["palmRight", { bone: "rightHand", frame: origin }],
      ["heelLeft", { bone: "leftFoot", frame: { ...origin, position: { ...zero, z: -0.125 } } }],
    ]),
  };
  const rigs = new Map([["actor", rig]]);
  const props: IRetainedProps = {
    declarations: [{ id: "blade", frame: origin, points: {}, held: { subject: "actor", side: "right", site: "grip" } }],
    sites: new Map([["blade", new Map([
      ["grip", origin], ["point", { ...origin, position: forward }],
      ["edge", { ...origin, position: { ...zero, z: 0.5 } }],
    ])]]),
  };
  const hold = initialCustody(props, rigs, interval);
  assert.ok(hold.success);
  return { rigs, props, custody: hold.value, terminal: interval.end, actors: new Set(["actor"]),
    declarations: new Map([["blade", props.declarations[0]!]]), driven: new Map(), base: actor };
}

function snapshot(...humans: IHumanAction[]): IPerformanceSnapshot {
  return { selection: { target: "performance", id: "strike" }, environment: undefined, groupContacts: [],
    performers: [], simulations: [], props: [], forces: [],
    timing: { interval, humans, performers: ["actor"], actions: humans.map((item) => item.row),
      tracks: [], calls: [], cues: [], events: [], interactions: [] } };
}

function blow(options: Partial<Weapon.IStrike<string>> = {}): IHumanAction.Part {
  return { type: "strike", props: {
    start: "wind", time: "hit", limb: "rightArm", outcome: { type: "land" },
    target: { type: "world", transform: mark }, speed: 2, follow: 0, ...options,
  } };
}

/** All that the refused actions have wrong. */
function faults({ refusals }: ReturnType<typeof prepareStrike>) {
  return refusals.flatMap(({ errors }) => errors);
}

function read(track: IGoalTrack, filmSecond: number): Goal {
  const result = track.at({ filmSecond }, actor());
  assert.ok(result.success && result.value);
  return result.value;
}

function placed(goal: Goal, contact: Vector): Vector {
  assert.ok(goal.rotation);
  return Rigid.preparePoint({ position: goal.point, rotation: goal.rotation })(contact);
}

test("a metre from rest in one second at constant acceleration reaches two m/s and brakes over the next metre", () => {
  const strike = blow({ follow: 1, throughTime: "turn", end: "back" });
  const result = prepareStrike(snapshot({ row, parts: [strike] }), context());
  assert.deepEqual(result.refusals, []);
  const track: IGoalTrack = result.value.arms[0]!;
  for (const [t, y] of [[3, -2], [1.5, -0.25], [2.5, -1.75], [2, -1], [4, 0], [1.5, -0.25]] as const) {
    const goal: Goal = read(track, t);
    assert.ok(nclose(goal.point.y, y, precision));
    assert.equal(goal.touch, t === 2 ? true : undefined);
  }
  assert.ok(vclose(result.value.locators[0]!.point!.velocity, { ...zero, y: -2 }, precision));
});

test("a short windup delivers forward to contact with the stated incoming speed", () => {
  const strike = blow({ speed: 6, follow: 0.25, throughTime: "turn" });
  const result = prepareStrike(snapshot({ row, parts: [strike] }), context());
  assert.deepEqual(result.refusals, []);
  const distance = (second: number) => -read(result.value.arms[0]!, second).point.y;
  let previous = distance(1);
  for (let i = 1; i <= 64; ++i) {
    const next = distance(1 + i / 64);
    assert.ok(previous < next && next <= 1);
    previous = next;
  }
  const h = 2 ** -20;
  assert.ok(Math.abs((1 - distance(2 - h)) / h - 6) < 24 * h);
});

test("a short staged follow brakes from impact speed without passing the turn", () => {
  const strike = blow({ follow: 0.25, throughTime: "turn" });
  const result = prepareStrike(snapshot({ row, parts: [strike] }), context());
  assert.deepEqual(result.refusals, []);
  const track = result.value.arms[0]!;
  const h = 2 ** -20;
  const distance = (t: number) => -read(track, 2 + t).point.y - 1;
  assert.ok(Math.abs(distance(h) / h - 2) < 16 * h);
  assert.ok(Math.abs((distance(1) - distance(1 - h)) / h) < h);
  assert.ok(nclose(distance(0.5), 0.24, precision));
  assert.equal(distance(1), 0.25);
  assert.equal(distance(0), 0);
  let previous = 0;
  for (let i = 1; i <= 64; ++i) {
    const next = distance(i / 64);
    assert.ok(previous < next && next <= 0.25);
    previous = next;
  }
});

test("a thrust aims the measured point and keeps the same grip after the authored stop", () => {
  const ctx: IGoalContext = context();
  const grip: Reader.ICustody = ctx.custody![0]!;
  let reads: number = 0;
  const counted: Reader.ICustody = { ...grip, get frame(): Frame { ++reads; return grip.frame; } };
  const thrust = blow({ effector: { type: "held", prop: "blade", site: "point" }, taken: true });
  const result = prepareStrike(snapshot({ row, parts: [thrust, tool] }), { ...ctx, custody: [counted] });
  assert.deepEqual(result.refusals, []);
  const locator = result.value.locators[0]!;
  assert.equal(locator.tool?.side, "right");
  assert.ok(locator.taken);
  const guard: IGoalTrack = {
    performer: "actor", action: "guard", limb: "rightArm", start: 0, end: 4,
    transport: { prop: "blade", stop: 1 }, at: () => ({ success: true, value: null }),
  };
  const merged = mergeGrips([guard], result.value.arms);
  assert.ok(nclose(merged[0]!.end, 1, precision));
  for (const time of [4, 2, 3, 2]) {
    const goal: Goal = read(result.value.arms[0]!, time);
    assert.ok(vclose(placed(goal, forward), down, precision));
    assert.ok(vclose(Q.rotateVector(goal.rotation!, forward), down, precision));
  }
  assert.equal(reads, 1);
});

test("a cut stages the edge above the mark and lands it facing down with the point forward", () => {
  const cut = blow({ start: "start", windupTime: "wind", swing: 90,
    windup: { target: { type: "world", transform: { ...origin, position: up } } },
    effector: { type: "held", prop: "blade", site: "edge" } });
  const result = prepareStrike(snapshot({ row, parts: [cut,
    { type: "custodyTool", props: { prop: "blade", tip: "point", from: "grip", edge: "edge" } },
  ] }), context());
  assert.deepEqual(result.refusals, []);
  const track: IGoalTrack = result.value.arms[0]!;
  const wind: Goal = read(track, 1);
  const hit: Goal = read(track, 2);
  assert.ok(vclose(placed(wind, { ...zero, z: 0.5 }), up, precision));
  assert.ok(vclose(Q.rotateVector(wind.rotation!, forward), up, precision));
  assert.ok(vclose(placed(hit, { ...zero, z: 0.5 }), down, precision));
  assert.ok(vclose(Q.rotateVector(hit.rotation!, forward), forward, precision));
  assert.ok(vclose(Q.rotateVector(hit.rotation!, up), down, precision));
});

test("a reached heel uses its ankle offset and a feint never publishes a hit", () => {
  const reached: IHumanAction.Part = { type: "reachStrike", props: {
    limb: "leftLeg", side: "left", drive: { type: "speed", speed: 2 }, start: "wind", time: "hit",
    end: "back", through: down, follow: 0, goal: { effector: { type: "foot", side: "left", point: "heel" },
      target: { type: "world", transform: mark }, align: "frame" },
  } };
  const heel = prepareStrike(snapshot({ row, parts: [reached] }), context());
  assert.deepEqual(heel.refusals, []);
  assert.ok(vclose(read(heel.value.arms[0]!, 2).point, { ...down, z: 0.125 }, precision));
  const early = prepareStrike(snapshot({ row, parts: [{ ...reached, props: { ...reached.props, impact: 0.55 } }] }), context());
  assert.equal(faults(early)[0]?.value, 0.55);
  assert.equal(faults(early)[0]?.segments.at(-1), "impact");
  const shown = prepareStrike(snapshot({ row, parts: [blow({ outcome: { type: "feint", share: 0.5 }, end: "back" })] }), context());
  assert.deepEqual(shown.refusals, []);
  assert.ok(nclose(read(shown.value.arms[0]!, 2).point.y, -0.5, precision));
  assert.equal(shown.value.locators.length, 0);
});

test("a heel opposes the target normal while retaining its authored tangent and entered knee", () => {
  const rotation = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const part: IHumanAction.Part = { type: "reachStrike", props: {
    limb: "leftLeg", side: "left", drive: { type: "speed", speed: 2 }, start: "wind", time: "hit",
    end: "back", through: down, follow: 0, goal: { effector: { type: "foot", side: "left", point: "heel" },
      target: { type: "world", transform: { ...mark, rotation } }, align: "contact" },
  } };
  const result = prepareStrike(snapshot({ row, parts: [part] }), context());
  assert.deepEqual(result.refusals, []);
  const goal = read(result.value.arms[0]!, 2);
  assert.ok(vclose(Q.rotateVector(goal.rotation!, up), down, precision));
  assert.ok(vclose(Q.rotateVector(goal.rotation!, forward), Q.rotateVector(rotation, forward), precision));
  assert.ok(vclose(goal.bend, up, precision));
});

test("a long swing follows the signed turn instead of reversing at a half revolution", () => {
  const cut = blow({ start: "start", windupTime: "wind", swing: 270,
    windup: { target: { type: "world", transform: origin } },
    effector: { type: "held", prop: "blade", site: "edge" } });
  const result = prepareStrike(snapshot({ row, parts: [cut,
    { type: "custodyTool", props: { prop: "blade", tip: "point", from: "grip", edge: "edge" } },
  ] }), context());
  assert.deepEqual(result.refusals, []);
  const halfway: Goal = read(result.value.arms[0]!, 1.5);
  assert.ok(vclose(Q.rotateVector(halfway.rotation!, forward),
    { x: 0, y: Math.SQRT1_2, z: -Math.SQRT1_2 }, precision));
});

test("live aim follows a lateral target without inheriting its speed at contact", () => {
  const ctx: IGoalContext = context();
  const moving: IGoalContext = {
    ...ctx, actors: new Set(["actor", "partner"]),
    base(id, instant) {
      return id === "actor" ? actor() : { ...actor(), id,
        root: { ...origin, position: { ...down, x: instant.filmSecond - 2 } } };
    },
  };
  const target = { type: "root", entity: "partner" } as const;
  const result = prepareStrike(snapshot({ row, parts: [blow({ target })] }), moving);
  assert.deepEqual(result.refusals, []);
  const track: IGoalTrack = result.value.arms[0]!;
  assert.ok(read(track, 1.5).point.x < 0);
  assert.ok(vclose(read(track, 2).point, down, precision));
  // A co-moving contact would drift one metre per second laterally.
  // A zero lateral tangent gives at least quadratic decay in time.
  const step: number = 1 / 16;
  assert.ok(Math.abs(read(track, 2 - step).point.x) <= step * step);
  const frozen = prepareStrike(snapshot({ row, parts: [blow({ target, tracking: "launch" })] }), moving);
  assert.deepEqual(frozen.refusals, []);
  assert.ok(vclose(read(frozen.value.arms[0]!, 2).point, { ...down, x: -1 }, precision));
});

test("cutting one repeated thrust before impact preserves the tool and withholds that occurrence's permission", () => {
  const thrust = blow({ effector: { type: "held", prop: "blade", site: "point" }, taken: true });
  const first: Reader.IAction = { ...row, interval: { start: 0, end: 1.5 } };
  const next: Reader.IAction = { ...row, entry: 1.5, interval: { start: 1.5, end: 4 },
    occurrence: { ...row.occurrence, iterations: [1] },
    instants: [{ name: "wind", filmSecond: 2 }, { name: "hit", filmSecond: 3 }] };
  const result = prepareStrike(snapshot({ row: first, parts: [tool, thrust] }, { row: next, parts: [tool, thrust] }), context());
  assert.deepEqual(result.refusals, []);
  const [a, b] = result.value.locators;
  assert.ok(a?.tool && !a.taken && !a.struck && a.contact === undefined);
  assert.ok(b?.taken && b.row === next && nclose(b.contact!, 3, precision));
  assert.equal(result.value.arms[0]!.at({ filmSecond: 2 }, actor()).value, null);
});

/** The test actor with more joints at world places. */
function posed(extra: Partial<Record<keyof typeof Index, Vector>>, root: Frame = origin): Reader.ISubject {
  const bones: (IAutoMovieResolvedBone | undefined)[] = [...actor().bones!];
  for (const [bone, worldPosition] of Object.entries(extra) as [keyof typeof Index, Vector][])
    bones[Index[bone]] = { bone, worldPosition, localRotation: origin.rotation, worldRotation: origin.rotation };
  return { ...actor(), root, bones };
}

test("a knee driven at a virtual opponent runs as a pin of the shank to the declared distance and height", () => {
  const knee = blow({ limb: "rightLeg", effector: { type: "knee", side: "right" }, through: down,
    target: { type: "surfacePatch", of: { kind: "none", line: "low", range: 0.75 },
      placement: { type: "offset", up: 0.125, out: 0 } },
    outcome: { type: "extend" }, end: "back" });
  const base = context();
  const cap: Frame = { ...origin, position: { ...zero, z: 0.0625 } };
  const rig: IRig = { ...base.rigs.get("actor")!, sites: new Map([["kneeRight", { bone: "rightLowerLeg", frame: cap }]]) };
  const body = posed({ hips: { ...up, y: 0.5 }, rightLowerLeg: { ...zero, y: 0.25 } });
  const result = prepareStrike(snapshot({ row, parts: [knee] }), {
    ...base, rigs: new Map([["actor", rig]]), base: () => body,
  });
  assert.deepEqual(result.refusals, []);
  assert.equal(result.value.arms.length, 0);
  assert.equal(result.value.locators.length, 0);
  const pin = result.value.pins[0]!;
  assert.equal(pin.bone, "rightLowerLeg");
  assert.ok(vclose(pin.at({ filmSecond: 1 })!.position!, { x: 0, y: 0.25, z: 0.0625 }, precision));
  const hit = pin.at({ filmSecond: 2 })!;
  assert.ok(vclose(hit.position!, { x: 0, y: 0.625, z: 0.75 }, precision));
  assert.equal(hit.reach, "along");
  assert.equal(hit.rotation, null);
  assert.ok(vclose(pin.at({ filmSecond: 4 })!.position!, { x: 0, y: 0.25, z: 0.0625 }, precision));
  assert.equal(pin.at({ filmSecond: 0.5 }), null);
});

test("a head strike without a stated speed arrives with the speed of a constant acceleration", () => {
  const butt = blow({ limb: undefined, speed: undefined });
  const base = context();
  const rig: IRig = { ...base.rigs.get("actor")!, sites: new Map([["forehead", { bone: "head", frame: origin }]]) };
  const body = posed({ head: zero });
  const result = prepareStrike(snapshot({ row, parts: [butt] }), {
    ...base, rigs: new Map([["actor", rig]]), base: () => body,
  });
  assert.deepEqual(result.refusals, []);
  const pin = result.value.pins[0]!;
  assert.ok(nclose(pin.at({ filmSecond: 1.5 })!.position!.y, -0.25, precision));
  assert.equal(pin.at({ filmSecond: 2 })!.reach, "exact");
  assert.ok(vclose(result.value.locators[0]!.point!.velocity, { ...zero, y: -2 }, precision));
  assert.equal(result.value.locators[0]!.point!.side, null);
});

test("a landing on a partner holds to the struck bone and may turn about its normal", () => {
  const base = context();
  const struck: Frame = { ...origin, position: down };
  const rig: IRig = { parents: new Map(), sites: new Map([["sternum", { bone: "chest", frame: origin }]]) };
  const partner = posed({ chest: zero }, struck);
  const result = prepareStrike(snapshot({ row, parts: [blow({ target: { type: "site", entity: "partner", site: "sternum" } })] }), {
    ...base, actors: new Set(["actor", "partner"]), rigs: new Map([...base.rigs, ["partner", rig]]),
    base: (id) => id === "actor" ? actor() : { ...partner, id },
  });
  assert.deepEqual(result.refusals, []);
  const track = result.value.arms[0]!;
  const at = track.terms!({ filmSecond: 2 })!;
  assert.deepEqual(at.on, { performer: "partner", bone: "chest" });
  assert.deepEqual(at.free.map(({ share, motions }) => [share, motions[0]!.type, motions[0]!.axis]), [[1, "turn", up]]);
  assert.equal(track.terms!({ filmSecond: 1.5 })!.on, null);
  assert.equal(read(track, 1.5).reach, "along");
  assert.equal(read(track, 2).reach, "exact");
  assert.equal(read(track, 2 - 1 / 48).reach, "exact");
});

test("a peak speed is read at the skill and lands at the share of it that the limb keeps", () => {
  const peak = { key: "punch.peak", novice: 2, elite: 6, unit: "m/s", source: { type: "provisional", missing: "test" } } as const;
  const speed = (options: Partial<Weapon.IStrike<string>>) => {
    const result = prepareStrike(snapshot({ row, parts: [blow({ speed: undefined, peak, ...options })] }), context());
    assert.deepEqual(result.refusals, []);
    return -result.value.locators[0]!.point!.velocity.y;
  };
  assert.ok(nclose(speed({}), 4 * 0.78, precision));
  assert.ok(nclose(speed({ impact: 0.5 }), 2, precision));
});

test("a glancing blow passes by the width of the hand and runs on with its speed", () => {
  const base = context();
  const rig: IRig = { ...base.rigs.get("actor")!, segments: { segments: [{ bone: "rightHand", shapes: [
    { kind: "sphere", id: "hand", material: "flesh", transform: origin, radius: 0.0625 }] }] } as unknown as IRig["segments"] };
  const result = prepareStrike(snapshot({ row, parts: [blow({ outcome: { type: "graze" }, follow: undefined, end: "back" })] }),
    { ...base, rigs: new Map([["actor", rig]]) });
  assert.deepEqual(result.refusals, []);
  const track = result.value.arms[0]!;
  assert.ok(vclose(read(track, 2).point, { x: 0.125, y: -1, z: 0 }, precision));
  const h = 2 ** -20;
  assert.ok(Math.abs((-1 - read(track, 2 + h).point.y) / h - 2) < 16 * h);
  assert.ok(vclose(read(track, 4).point, zero, precision));
});

test("an offered forearm takes the blow on its pad, its own thickness off the struck region", () => {
  const base = context();
  const guard: Reader.IAction = { ...row, performer: "partner", action: "cover" };
  const jab = blow({ target: { type: "root", entity: "partner" } });
  const pad = { bone: "leftLowerArm" as const, frame: origin };
  const rig: IRig = { parents: new Map(), sites: new Map([["forearmLeft", pad]]),
    segments: { segments: [{ bone: "leftLowerArm", shapes: [
      { kind: "sphere", id: "forearm", material: "flesh", transform: origin, radius: 0.125 }] }] } as unknown as IRig["segments"] };
  const partner = posed({ leftLowerArm: up }, mark);
  const ctx: IGoalContext = { ...base, actors: new Set(["actor", "partner"]), rigs: new Map([...base.rigs, ["partner", rig]]),
    base: (id) => id === "actor" ? posed({ rightUpperArm: up }) : { ...partner, id } };
  const result = prepareStrike(snapshot({ row, parts: [jab] },
    { row: guard, parts: [{ type: "offerLimb", props: { limb: "leftArm", start: "wind", end: "turn" } }] }), ctx);
  assert.deepEqual(result.refusals, []);
  const pin = result.value.pins[0]!;
  assert.equal(pin.bone, "leftLowerArm");
  assert.ok(vclose(pin.at({ filmSecond: 2 })!.position!, { x: 0, y: -0.75, z: 0 }, precision));
  assert.equal(pin.at({ filmSecond: 2 })!.reach, "exact");
  assert.ok(vclose(pin.at({ filmSecond: 4 })!.position!, zero, precision));
  const fist = result.value.arms[0]!;
  assert.ok(vclose(read(fist, 2).point, { x: 0, y: -0.75, z: 0 }, precision));
  assert.deepEqual(fist.terms!({ filmSecond: 2 })!.on, { performer: "partner", bone: "leftLowerArm" });
});

test("an unplaced surface cannot receive a hand contact either", () => {
  const hand = blow({
    effector: { type: "hand", side: "right", surface: "palm" },
    target: { type: "surfacePatch", of: { kind: "none" }, placement: { type: "offset", up: 0, out: 0 } },
  });
  const result = prepareStrike(snapshot({ row, parts: [hand] }), context());
  assert.equal(faults(result)[0]?.kind, "reference");
  assert.equal(faults(result)[0]?.segments.at(-1), "at");
});

test("incomplete clocks, ambiguous grips and permission without a stopped held landing refuse", () => {
  const blade = blow({ effector: { type: "held", prop: "blade", site: "point" }, taken: true });
  const ctx: IGoalContext = context();
  const grip: Reader.ICustody = ctx.custody![0]!;
  for (const [parts, kind, scope] of [
    [[blow({ follow: 1 })], "timing", ctx],
    [[blow({ windupTime: "wind", windup: { target: { type: "world", transform: mark } } })], "timing", ctx],
    [[blow({ through: { ...zero, x: 2 } })], "range", ctx],
    [[blow({ taken: true })], "conflict", ctx],
    [[blade], "reference", ctx],
    [[tool, blade], "side", { ...ctx, custody: [grip, grip] }],
    [[tool, blade], "reference", { ...ctx, custody: [{ ...grip, interval: { start: 0, end: 1.5 } }] }],
    [[{ type: "custodyTool", props: { prop: "blade", tip: "absent" } }], "reference", ctx],
    [[blow({ outcome: { type: "graze" } })], "reference", ctx],
    [[blow({ speed: undefined })], "service", ctx],
    [[blow({ limb: undefined, effector: { type: "elbow", side: "right" } })], "side", ctx],
    [[blow({ outcome: { type: "miss", clearance: 0 } })], "range", ctx],
    [[blow({ brace: { flexion: 0, twist: -75 } })], "range", ctx],
    [[blow({ aim: { x: 0, z: 0, variation: 2 } })], "range", ctx],
    [[blow({ tracking: "corrected" })], "reference", ctx],
    [[blow({ brace: { flexion: 0, twist: -75 }, bend: { type: "pole", target: { type: "world", transform: origin } },
      windup: { target: { type: "world", transform: origin }, rotation: origin.rotation }, end: "back" })], "conflict", ctx],
  ] as const) {
    const result = prepareStrike(snapshot({ row, parts }), scope);
    assert.equal(faults(result)[0]?.kind, kind);
    assert.equal(result.value.arms.length + result.value.pins.length + result.value.locators.length + result.value.consumed.size, 0);
  }
});

test("a braced hand aims the striking surface with locked wrist and forearm angles", () => {
  const seg = (bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number, z = 0): IAutoMovieBone =>
    ({ bone, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z } } });
  const skeleton: IAutoMovieSkeleton = { id: "arm", bones: [
    seg("hips", null, 0, 1),
    seg("chest", "hips", 0, 0.4),
    seg("rightShoulder", "chest", -0.05, 0.05),
    seg("rightUpperArm", "rightShoulder", -0.15, 0),
    seg("rightLowerArm", "rightUpperArm", -0.3, 0),
    seg("rightHand", "rightLowerArm", -0.26, 0),
  ] };
  const resolvePose = K.prepareResolvePose(skeleton, Axes, Rest);
  const resolve = (pose: Parameters<typeof resolvePose>[0]) => K.indexResolvedBones(resolvePose(pose));
  const restBones = resolve({ skeleton: skeleton.id, root: null, joints: [] });
  const contact = { x: -0.08, y: 0, z: 0.04 };
  const rig: IRig = {
    human: true, skeleton, resolve,
    parents: new Map(skeleton.bones.map((b) => [b.bone, b.parent])),
    sites: new Map([["palmRight", { bone: "rightHand", frame: { position: contact, rotation: origin.rotation } }]]),
  };
  const body = (z = 0): Reader.ISubject => ({
    ...actor(), root: { ...origin, position: { x: 0, y: 0, z } }, bones: restBones,
  });
  const ctx: IGoalContext = {
    ...context(), rigs: new Map([["actor", rig]]),
    base: (_, instant) => body(instant.filmSecond >= 1 && instant.filmSecond <= 2 ? (instant.filmSecond - 1) * 0.1 : 0.1),
  };
  const shoulder = restBones[Index.rightUpperArm]!.worldPosition;
  const target: Frame = { position: { x: shoulder.x, y: shoulder.y, z: 0.72 }, rotation: origin.rotation };
  const pole: Frame = { position: { x: shoulder.x - 0.15, y: shoulder.y - 0.15, z: 0.2 }, rotation: origin.rotation };
  const chamber = { type: "offset", of: { type: "root" }, transform: { position: { x: shoulder.x, y: shoulder.y, z: 0.3 }, rotation: origin.rotation } } as const;
  const braced: Partial<Weapon.IStrike<string>> = {
    start: "start", windupTime: "wind", time: "hit", throughTime: "turn", end: "back",
    effector: { type: "hand", side: "right", surface: "palm" },
    target: { type: "world", transform: target },
    windup: { target: chamber },
    bend: { type: "pole", target: { type: "world", transform: pole } },
    through: forward, speed: 4, follow: 0.06,
    brace: { flexion: -40, twist: 60 },
  };
  const result = prepareStrike(snapshot({ row, parts: [blow(braced)] }), ctx);
  assert.deepEqual(result.refusals, []);
  const track = result.value.arms[0]!;
  const atImpact = track.at({ filmSecond: 2 }, body(0.1));
  assert.ok(atImpact.success && atImpact.value);
  assert.equal(atImpact.value.touch, true);
  assert.ok(vclose(placed(atImpact.value, contact), target.position, 1e-6));
  const atTurn = track.at({ filmSecond: 3 }, body(0.1));
  assert.ok(atTurn.success && atTurn.value);
  assert.ok(vclose(placed(atTurn.value, contact), { ...target.position, z: target.position.z + 0.06 }, 1e-6));
  const outOfRange = prepareStrike(snapshot({ row, parts: [blow({
    ...braced, brace: { flexion: -180, twist: 0 },
  })] }), ctx);
  assert.equal(faults(outOfRange)[0]?.kind, "range");
});

test("a miss strike offsets the landing outward along the target normal and omits touch", () => {
  const miss = blow({ outcome: { type: "miss", clearance: 0.15 }, end: "back" });
  const result = prepareStrike(snapshot({ row, parts: [miss] }), context());
  assert.deepEqual(result.refusals, []);
  const atImpact = read(result.value.arms[0]!, 2);
  assert.equal(atImpact.touch, undefined);
  assert.ok(vclose(atImpact.point, { x: 0, y: -0.85, z: 0 }, precision));
});

/** A strike of the reach vocabulary by the right hand, with a goal of its own. */
function reached(goal: Partial<Extract<IHumanAction.Part, { type: "reachStrike" }>["props"]["goal"]>,
  corrections?: Extract<IHumanAction.Part, { type: "reachStrike" }>["props"]["corrections"]): IHumanAction.Part {
  return { type: "reachStrike", props: {
    limb: "rightArm", side: "right", drive: { type: "speed", speed: 2 }, start: "wind", time: "hit", end: "back",
    through: down, follow: 0, ...(corrections && { corrections }), goal: {
      effector: { type: "hand", side: "right", surface: "palm" },
      target: { type: "world", transform: mark }, align: "frame", ...goal },
  } };
}

test("a correction adds a minimum-jerk displacement that is whole at the contact and leaves its speed", () => {
  const displacement: Vector = { x: 0.5, y: 0, z: 0 };
  const result = prepareStrike(snapshot({ row, parts: [reached({}, [{ start: 1.5, end: 2, displacement }])] }), context());
  assert.deepEqual(result.refusals, []);
  const track: IGoalTrack = result.value.arms[0]!;
  assert.equal(read(track, 1.5).point.x, 0);
  assert.ok(nclose(read(track, 1.75).point.x, 0.25, precision));
  assert.ok(nclose(read(track, 1.75).point.y, -0.5625, precision));
  assert.ok(vclose(read(track, 2).point, { ...down, x: 0.5 }, precision));
  const h: number = 2 ** -20;
  assert.ok(Math.abs((0.5 - read(track, 2 - h).point.x) / h) < 64 * h);
  assert.ok(vclose(read(track, 4).point, zero, precision));
  for (const unit of [{ start: 1.5, end: 2.5 }, { start: 0.5, end: 2 }])
    assert.equal(prepareStrike(snapshot({ row, parts: [reached({}, [{ ...unit, displacement }])] }), context()).refusals.length, 1);
});

test("a corrected blow meets the place that the target had one delay before the contact", () => {
  const base: IGoalContext = context();
  const moving: IGoalContext = { ...base, actors: new Set(["actor", "partner"]),
    base: (id, instant) => id === "actor" ? actor() : { ...actor(), id,
      root: { ...origin, position: { ...down, x: instant.filmSecond - 1 } } } };
  const target = { type: "root", entity: "partner" } as const;
  const result = prepareStrike({ ...snapshot({ row, parts: [blow({ target, tracking: "corrected" })] }),
    performers: [{ id: "actor", seed: 7 }] as unknown as IPerformanceSnapshot["performers"] }, moving);
  assert.deepEqual(result.refusals, []);
  const track: IGoalTrack = result.value.arms[0]!;
  // The target runs one metre a second. Nothing is answered within the least reaction.
  assert.equal(read(track, 1.1).point.x, 0);
  const met: number = read(track, 2).point.x;
  assert.ok(met > 0 && met < 1 - 0.1);
  assert.ok(nclose(met * 24, Math.round(met * 24), 1e-9));
  const h: number = 2 ** -20;
  assert.ok(Math.abs((met - read(track, 2 - h).point.x) / h) < 1e-3);
});

test("repeated blows spread within the struck region and hold their aim without a variation", () => {
  const base: IGoalContext = context();
  const rig: IRig = { parents: new Map(), sites: new Map([["sternum", { bone: "chest", frame: origin }]]),
    segments: { segments: [{ bone: "chest", shapes: [
      { kind: "sphere", id: "chest", material: "flesh", transform: origin, radius: 0.0625 }] }] } as unknown as IRig["segments"] };
  const partner = posed({ chest: zero }, mark);
  const ctx: IGoalContext = { ...base, actors: new Set(["actor", "partner"]), rigs: new Map([...base.rigs, ["partner", rig]]),
    base: (id) => id === "actor" ? actor() : { ...partner, id } };
  function land(iteration: number, variation: number): Vector {
    const turn: Reader.IAction = { ...row, occurrence: { ...row.occurrence, iterations: [iteration] } };
    const result = prepareStrike({ ...snapshot({ row: turn, parts: [blow({ aim: { x: 0, z: 0, variation, skill: 0 },
      target: { type: "site", entity: "partner", site: "sternum" } })] }),
    performers: [{ id: "actor", seed: 7 }] as unknown as IPerformanceSnapshot["performers"] }, ctx);
    assert.deepEqual(result.refusals, []);
    return read(result.value.arms[0]!, 2).point;
  }
  const places: Vector[] = [0, 1, 2].map((iteration) => land(iteration, 1));
  for (const place of places) {
    assert.ok(nclose(place.y, -1, precision));
    assert.ok(Math.hypot(place.x, place.z) <= 0.0625);
  }
  assert.equal(new Set(places.map(({ x }) => x)).size, 3);
  assert.deepEqual(land(0, 1), places[0]);
  assert.ok(vclose(land(0, 0), down, precision));
});

test("two blows of one occurrence publish two landings", () => {
  const second = blow({ start: "hit", time: "turn", limb: "leftLeg",
    effector: { type: "foot", side: "left", point: "heel" } });
  const result = prepareStrike(snapshot({ row, parts: [blow(), second] }), context());
  assert.deepEqual(result.refusals, []);
  assert.deepEqual(result.value.locators.map(({ contact }) => contact), [2, 3]);
});

test("an offered limb refuses an inverted or missing window", () => {
  const bad = { type: "offerLimb", props: { limb: "leftArm", start: "hit", end: "wind" } } as const;
  const result = prepareStrike(snapshot({ row, parts: [bad] }), context());
  assert.equal(faults(result)[0]?.kind, "timing");
});

test("two faulty actions are both refused, and the sound one beside them strikes", () => {
  const first: Reader.IAction = { ...row, action: "first" }, second: Reader.IAction = { ...row, action: "second" };
  const result = prepareStrike(snapshot({ row: first, parts: [blow({ speed: undefined })] }, { row, parts: [blow()] },
    { row: second, parts: [tool, tool] }), context());
  assert.deepEqual(result.refusals.map(({ action, errors }) => [action, errors[0]?.kind]), [["first", "service"], ["second", "conflict"]]);
  assert.deepEqual(result.value.arms.map(({ action }) => action), ["blow"]);
});

test("a blow lands on the body where the action that covers it is refused", () => {
  const base = context();
  const cover: Reader.IAction = { ...row, performer: "partner", action: "cover" };
  const rig: IRig = { parents: new Map(), sites: new Map([["forearmLeft", { bone: "leftLowerArm", frame: origin }]]),
    segments: { segments: [{ bone: "leftLowerArm", shapes: [
      { kind: "sphere", id: "forearm", material: "flesh", transform: origin, radius: 0.125 }] }] } as unknown as IRig["segments"] };
  const partner = posed({ leftLowerArm: up }, mark);
  const result = prepareStrike(snapshot({ row, parts: [blow({ target: { type: "root", entity: "partner" } })] },
    { row: cover, parts: [{ type: "offerLimb", props: { limb: "leftArm", start: "wind", end: "turn" } }, tool, tool] }),
  { ...base, actors: new Set(["actor", "partner"]), rigs: new Map([...base.rigs, ["partner", rig]]),
    base: (id) => id === "actor" ? posed({ rightUpperArm: up }) : { ...partner, id } });
  assert.deepEqual(result.refusals.map(({ performer }) => performer), ["partner"]);
  assert.equal(result.value.pins.length, 0);
  assert.ok(vclose(read(result.value.arms[0]!, 2).point, down, precision));
});
