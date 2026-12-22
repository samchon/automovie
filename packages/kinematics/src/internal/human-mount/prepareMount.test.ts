import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTargetSite as Site,
  IAutoMovieMotionHumanBase as Base,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareGoalFits } from "../human-action/prepareGoalFits";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { prepareRide } from "../human-ride/prepareRide";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { mountSites, prepareMount } from "./prepareMount";

const zero: Vector = { x: 0, y: 0, z: 0 };
const origin: Frame = { position: zero, rotation: Q.identity() };
const down = { x: 0, y: 0, z: 1, w: 0 };
const roll = Q.prepareAxisAngle({ ...zero, z: 1 });
// Roundoff in metre-scale FK, clinical angle decomposition and rigid placement.
const rounding: number = 1e-12;

function site(name: string): Site {
  return { type: "site", entity: "bike", site: name };
}

type Window = Base.ISupportContact<string>;

const windows: Window[] = [
  { effector: { type: "pelvis" }, target: site("seat") },
  ...(["left", "right"] as const).flatMap((side): Window[] => [
    { effector: { type: "foot", side }, end: "leave", lift: 0.25 },
    { effector: { type: "foot", side }, start: "land", target: site(side + "Peg") },
    { effector: { type: "region", region: side === "left" ? "thighInnerLeft" : "thighInnerRight" },
      start: "land", target: site(side + "Flank") },
  ]),
];

const prior: Reader.IContact[] = (["seat", "leftFoot", "rightFoot"] as const).map((part) => ({
  performer: "a", action: "sit", start: 1, end: 2, part, counterpart: null,
  kind: part === "seat" ? "seat" : "plant",
  support: part === "seat" ? { kind: "prop", subject: "bike", point: "seat" } : { kind: "ground", height: 0 },
}));

function action(contacts: Window[] = windows, end: number = 6): IHumanAction {
  return { parts: [{ type: "support", props: { balance: "free", ends: "seated", contacts } }], row: {
    action: "transfer", performer: "a", program: "trip", occurrence: { root: "trip", path: [], iterations: [] },
    role: null, overlay: null, entry: 2, interval: { start: 2, end }, entryBase: "seated", exitBase: "seated",
    defaults: [], variations: [], requested: undefined, events: [], decisive: 5,
    instants: Object.entries({ start: 2, leave: 3, land: 5, end: 6 }).map(([name, filmSecond]) => ({ name, filmSecond })),
  } };
}

function snapshot(plan: IHumanAction): IPerformanceSnapshot {
  return { selection: { target: "performance", id: "trip" }, environment: undefined, groupContacts: [],
    performers: [], simulations: [], props: [], forces: [],
    timing: { interval: { start: 0, end: 8 }, humans: [plan], performers: ["a", "bike"], actions: [plan.row],
      tracks: [], calls: [], cues: [], events: [], interactions: [] } };
}

function fixture(change?: (name: string, frame: Frame, second: number) => Frame) {
  function bone(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], translation: Vector): IAutoMovieBone {
    return { bone, parent, rest: { ...Transform.identity(), translation }, constraint: null };
  }
  const bones = [bone("hips", null, { ...zero, y: 0.75 })];
  const sites = new Map<string, { bone: IAutoMovieBone["bone"]; frame: Frame }>([
    ["seat", { bone: "hips", frame: { position: { ...zero, y: -0.125 }, rotation: down } }],
  ]);
  const targets = new Map<string, Frame>([["seat", { ...origin, position: { ...zero, y: 0.625 } }]]);
  for (const side of ["left", "right"] as const) {
    const sign = side === "left" ? 1 : -1;
    const suffix = side === "left" ? "Left" : "Right";
    const x: number = sign * 0.125;
    bones.push(bone(`${side}UpperLeg`, "hips", { ...zero, x }),
      bone(`${side}LowerLeg`, `${side}UpperLeg`, { ...zero, z: 0.5 }),
      bone(`${side}Foot`, `${side}LowerLeg`, { ...zero, y: -0.625 }));
    sites.set("sole" + suffix, { bone: `${side}Foot`, frame: { position: { ...zero, y: -0.125 }, rotation: down } });
    sites.set("thighInner" + suffix, { bone: `${side}UpperLeg`,
      frame: { position: { x: -x / 2, y: 0, z: 0.25 }, rotation: roll(sign * 90) } });
    // A 3-4-5 triangle scaled by 1/8 lifts the ankle by 1/8 without moving the knee.
    targets.set(side + "Peg", { ...origin, position: { x, y: 0.125, z: 0.875 } });
    targets.set(side + "Flank", { position: { x: x / 2, y: 0.75, z: 0.25 }, rotation: roll(-sign * 90) });
  }
  const skeleton: IAutoMovieSkeleton = { id: "rider", bones };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  let resolutions = 0;
  const rig: IRig = { skeleton, sites, parents: new Map(bones.map((b) => [b.bone, b.parent])),
    resolve(pose) {
      ++resolutions;
      return K.indexResolvedBones(resolve(pose));
    } };
  const rider: Reader.ISubject = { id: "a", root: origin, placement: null, clinical: null, motion: null, polygon: null,
    velocity: zero, angularVelocity: zero, frames: [], travel: [], limbs: [], layers: [], coverage: null,
    surfaces: [], bindings: [], bones: rig.resolve!({ skeleton: skeleton.id, root: null, joints: [] }) };
  const context: IGoalContext = {
    rigs: new Map([["a", rig]]), actors: new Set(["a", "bike"]), driven: new Map(),
    props: { declarations: [], sites: new Map() }, declarations: new Map(), terminal: 8,
    base(id, { filmSecond, side }) {
      if (id === "a") return filmSecond === 2 && side === "left" ? rider : undefined;
      if (id !== "bike") return undefined;
      const root: Frame = { ...origin, position: { ...zero, z: (filmSecond - 2) / 16 } };
      const frames = Array.from(targets, ([name, frame]): Reader.IFrame => {
        const world = Rigid.prepareCompose(root)(change ? change(name, frame, filmSecond) : frame);
        return { performer: id, type: "site", path: [name], world: Transform.of(world.position, world.rotation) };
      });
      return { ...rider, id, root, frames, bones: null, velocity: { ...zero, z: 1 / 16 } };
    },
  };
  return { rig, rider, context, sites, count: () => resolutions };
}

/** Where the bearing point of a foot goal lies. */
function soleAt({ point, rotation, contact }: Pick<IAutoMovieHumanLimbGoal, "point" | "rotation" | "contact">): Vector {
  return Rigid.preparePoint({ position: point, rotation: rotation! })(contact!);
}

test("a carried seat leaves both soles grounded until lift and passes fitted bearings into an astride ride", () => {
  const { context, rig, rider, count } = fixture();
  const plan = action();
  const result = prepareMount(snapshot(plan), context, prior);
  assert.ok(result.success);
  const { roots, arms, contacts, footfalls } = result.value;
  const at = roots.get("a")!;
  assert.equal(at({ filmSecond: 2, side: "left" }).value, null);
  assert.equal(at({ filmSecond: 6, side: "right" }).value, null);
  const prepared = count();
  const swing = arms.find((item) => item.limb === "leftLeg" && item.start === 3)!;
  const hold = arms.find((item) => item.limb === "leftLeg" && item.end === 3)!;
  for (const second of [5, 4, 3, 4, 6]) {
    const instant: Reader.IInstant = { filmSecond: second, side: second === 6 ? "left" : "right" };
    const carried = at(instant);
    assert.ok(carried.success && carried.value);
    const actor = { ...rider, ...carried.value };
    const goal = swing.at(instant, actor);
    assert.ok(goal.success && goal.value?.rotation && goal.value.contact);
    const sole = Rigid.preparePoint({ position: goal.value.point, rotation: goal.value.rotation })(goal.value.contact);
    assert.ok(nclose(sole.y, second === 3 ? 0 : second === 4 ? 0.25 : 0.125, rounding));
    assert.equal(goal.value.planted, second >= 5);
    if (second === 3) {
      const held = hold.at({ filmSecond: second, side: "left" }, actor);
      assert.ok(held.success && held.value?.planted && vclose(held.value.point, goal.value.point, rounding));
    }
    if (second >= 5) assert.ok(nclose(sole.z, 0.875 + actor.root.position.z, rounding));
  }
  assert.equal(count(), prepared);
  assert.equal(footfalls.length, 2);
  for (const step of footfalls) {
    assert.equal(step.filmSecond, 5);
    assert.ok(vclose(step.velocity, { ...zero, z: 1 / 16 }, rounding));
  }
  assert.deepEqual(contacts.filter((c) => c.kind === "bear").map((c) => [c.part, c.region, c.start, c.end]), [
    ["leftUpperLeg", "thighInnerLeft", 5, 6], ["rightUpperLeg", "thighInnerRight", 5, 6],
  ]);
  const exit: Reader.IInstant = { filmSecond: 6, side: "left" };
  const fits = prepareGoalFits(arms, context.rigs, context.terminal);
  assert.ok(fits.success);
  const fitted = fits.value.get("a")!(exit, { ...rider, ...at(exit).value! });
  assert.ok(fitted.success);
  const entered = fitted.value;
  const ride: IHumanAction = { parts: [{ type: "ride", props: { site: site("seat"), posture: "astride",
    feet: { left: site("leftPeg"), right: site("rightPeg") } } }],
    row: { ...plan.row, action: "ride", entry: 6, interval: { start: 6, end: 8 },
      instants: [{ name: "start", filmSecond: 6 }, { name: "end", filmSecond: 8 }] } };
  const travel = prepareRide(snapshot(ride), { ...context, base: (id, t) => id === "a" ? entered : context.base(id, t) },
    contacts);
  assert.ok(travel.success);
  const final = travel.value.roots.get("a")!({ filmSecond: 8 });
  assert.ok(final.success && final.value);
  const foot = Rigid.prepareCompose(final.value.root)(rigSite(rig, entered.bones!, "soleRight")!);
  assert.ok(vclose(foot.position, { x: -0.125, y: 0.125, z: 1.25 }, rounding));
});

test("a cut before landing preserves the original apex and publishes no future plant or thigh", () => {
  const { context, rider } = fixture();
  const cut = prepareMount(snapshot(action(windows, 4)), context, prior);
  assert.ok(cut.success);
  assert.equal(cut.value.footfalls.length, 0);
  assert.deepEqual(cut.value.contacts.map((c) => [c.kind, c.start, c.end]), [
    ["seat", 2, 4], ["plant", 2, 3], ["plant", 2, 3],
  ]);
  const instant = { filmSecond: 4, side: "left" } as const;
  const root = cut.value.roots.get("a")!(instant).value!;
  const goal = cut.value.arms.find((t) => t.start === 3)!.at(instant, { ...rider, ...root });
  assert.ok(goal.success && goal.value && !goal.value.planted && nclose(goal.value.point.y, 0.375, rounding));
});

test("a transfer requires the prior seated pair and its measured receiving surfaces", () => {
  const plan = action();
  const trip = snapshot(plan);
  const { context, sites } = fixture();
  for (const item of prior) {
    assert.ok(!prepareMount(trip, context, prior.filter((p) => p !== item)).success);
    assert.ok(!prepareMount(trip, context, [...prior, item]).success);
    assert.ok(!prepareMount(trip, context, prior.map((p) => p === item ? { ...p, end: 1.5 } : p)).success);
  }
  const requested = mountSites([plan], "a");
  for (const name of ["soleLeft", "soleRight", "seat", "thighInnerLeft", "thighInnerRight"]) {
    assert.ok(requested.includes(name));
    const held = sites.get(name)!;
    sites.delete(name);
    assert.ok(!prepareMount(trip, context, prior).success);
    sites.set(name, held);
  }
});

test("the foot goes to its rest wherever the seat, the flank and the rest are", () => {
  const trip = snapshot(action());
  for (const name of ["seat", "rightFlank", "leftPeg", "leftFlank"]) {
    const { context, rider } = fixture((id, frame) => id !== name ? frame
      : id === "leftFlank" ? { ...frame, rotation: roll(90) }
        : { ...frame, position: { ...frame.position, x: 2 } });
    const result = prepareMount(trip, context, prior);
    assert.ok(result.success);
    const { arms, roots, contacts } = result.value;
    const instant = { filmSecond: 5, side: "right" } as const;
    const swing = arms.find((item) => item.limb === "leftLeg" && item.start === 3)!;
    const sole = soleAt(swing.at(instant, { ...rider, ...roots.get("a")!(instant).value! }).value!);
    // Three seconds on a carrier that drives 1/16 metre in each.
    assert.ok(vclose(sole, { x: name === "leftPeg" ? 2 : 0.125, y: 0.125, z: 0.875 + 3 / 16 }, rounding));
    assert.deepEqual(contacts.filter((c) => c.kind === "bear").map(({ support }) =>
      support.kind === "prop" && support.point), ["leftFlank", "rightFlank"]);
  }
});

test("a foot leaves raised ground from the place on which it was held", () => {
  const { context, rider } = fixture();
  const high: Reader.IContact = { ...prior[1]!, support: { kind: "ground", height: 0.125 } };
  const result = prepareMount(snapshot(action()), context, [prior[0]!, high, prior[2]!]);
  assert.ok(result.success);
  const actor = { ...rider, ...result.value.roots.get("a")!({ filmSecond: 3 }).value! };
  const legs = result.value.arms.filter((item) => item.limb === "leftLeg");
  const hold = legs.find((item) => item.end === 3)!.at({ filmSecond: 3, side: "left" }, actor).value!;
  const swing = legs.find((item) => item.start === 3)!.at({ filmSecond: 3, side: "right" }, actor).value!;
  assert.ok(nclose(soleAt(hold).y, 0.125, rounding));
  assert.ok(vclose(hold.point, swing.point, rounding));
  assert.ok(Q.angle(hold.rotation!, swing.rotation!) <= rounding);
});

test("the declaration cannot collapse a swing, borrow the dwell or share one flank", () => {
  const { context } = fixture();
  function replace(index: number, change: Partial<Window>) {
    const changed = windows.map((c, i) => i === index ? { ...c, ...change } : c);
    return prepareMount(snapshot(action(changed)), context, prior);
  }
  for (const change of [{ lift: undefined }, { lift: -1 }, { lift: 0 }, { end: "land" }, { end: "missing" }])
    assert.ok(!replace(1, change).success);
  assert.ok(!replace(2, { start: "end" }).success);
  assert.ok(!replace(6, { target: site("leftFlank") }).success);
  assert.ok(!replace(5, { target: site("leftPeg") }).success);
  assert.ok(!prepareMount(snapshot(action(windows.slice(0, -1))), context, prior).success);
  const immediate = replace(1, { end: "start" });
  assert.ok(immediate.success && !immediate.value.contacts.some((c) => c.part === "leftFoot" && c.start < 5));
});

test("a foot stays on a peg that moves after the landing", () => {
  const { context, rider } = fixture((name, frame, t) => name === "leftPeg" && t > 5
    ? { ...frame, position: { ...frame.position, y: 0.125 + (t - 5) / 4 } } : frame);
  const result = prepareMount(snapshot(action()), context, prior);
  assert.ok(result.success);
  const instant = { filmSecond: 5.5 };
  const actor = { ...rider, ...result.value.roots.get("a")!(instant).value! };
  const goal = result.value.arms.find((t) => t.start === 3 && t.limb === "leftLeg")!.at(instant, actor).value!;
  assert.ok(goal.planted);
  assert.ok(vclose(soleAt(goal), { x: 0.125, y: 0.25, z: 0.875 + 3.5 / 16 }, rounding));
});

test("a tilted peg takes the fitted sole normal without introducing undeclared thigh support", () => {
  // Turn the left peg about the ankle. A 30 degree roll offsets the sole
  // by half its ankle depth laterally and sqrt(3)/2 of that depth down.
  const { context, rider, rig, sites } = fixture((name, frame) => name === "leftPeg"
    ? { position: { x: 0.1875, y: 0.25 - Math.sqrt(3) / 16, z: 0.875 }, rotation: roll(30) } : frame);
  sites.delete("thighInnerLeft");
  sites.delete("thighInnerRight");
  const plan = action(windows.filter(({ effector }) => effector.type !== "region"));
  const result = prepareMount(snapshot(plan), context, prior);
  assert.ok(result.success);
  assert.equal(result.value.contacts.filter((c) => c.kind === "bear").length, 0);
  const fits = prepareGoalFits(result.value.arms, context.rigs, context.terminal);
  assert.ok(fits.success);
  const instant = { filmSecond: 5, side: "right" } as const;
  const root = result.value.roots.get("a")!(instant).value!;
  const fitted = fits.value.get("a")!(instant, { ...rider, ...root });
  assert.ok(fitted.success);
  const foot = Rigid.prepareCompose(root.root)(rigSite(rig, fitted.value.bones!, "soleLeft")!);
  const normal = Q.rotateVector(foot.rotation, { ...zero, y: 1 });
  assert.ok(vclose(normal, { x: 0.5, y: -Math.sqrt(3) / 2, z: 0 }, rounding));
  assert.ok(vclose(foot.position, { x: 0.1875, y: 0.25 - Math.sqrt(3) / 16, z: 1.0625 }, rounding));
});
