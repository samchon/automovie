import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTargetSite as Site,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IDrives } from "../human-drive/IDrives";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { prepareMovementClock } from "../movement/prepareMovementClock";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRig } from "../performance/retainedRigs";
import { prepareRide, rideSites } from "./prepareRide";
import { checkCarrier } from "./checkCarrier";
import { prepareHandlebars } from "./prepareHandlebars";
import { saddleSocket } from "./saddleSocket";

const zero: Vector = { x: 0, y: 0, z: 0 };
const origin: Frame = { position: zero, rotation: Q.identity() };
const down: Frame = { position: zero, rotation: { x: 0, y: 0, z: 1, w: 0 } };
const body: IRig = {
  parents: new Map(),
  sites: new Map<string, { bone: IAutoMovieResolvedBone["bone"]; frame: Frame }>([
    ["seat", { bone: "hips", frame: down }],
    ["soleLeft", { bone: "leftFoot", frame: down }],
    ["soleRight", { bone: "rightFoot", frame: down }],
    ["ballLeft", { bone: "leftFoot", frame: { ...down, position: { ...zero, z: 0.25 } } }],
    ["thighInnerLeft", { bone: "leftUpperLeg", frame: down }],
    ["thighInnerRight", { bone: "rightUpperLeg", frame: down }],
  ]),
};
// Allow roundoff in composing and inverting metre-scale rotations.
const tolerance: number = 32 * Number.EPSILON;
const seat: Site = { type: "site", entity: "bike", site: "seat" };
const seated = { type: "ride", props: { site: seat, posture: "seat", share: 0 } } as const;
const rests = { left: { ...seat, site: "leftPeg" }, right: { ...seat, site: "rightPeg" } };
const astride = { type: "ride", props: { site: seat, posture: "astride", feet: rests } } as const;

function rider(): Reader.ISubject {
  const bones: IAutoMovieResolvedBone[] = [];
  function add(bone: IAutoMovieResolvedBone["bone"], x: number, y: number): void {
    bones[Index[bone]] = { bone, worldPosition: { x, y, z: 0 },
      worldRotation: origin.rotation, localRotation: origin.rotation };
  }
  add("hips", 0, 1);
  add("leftFoot", 0.25, 0);
  add("rightFoot", -0.25, 0);
  add("leftUpperLeg", 0.25, 0.75);
  add("rightUpperLeg", -0.25, 0.75);
  add("leftLowerLeg", 0.25, 0.5);
  add("rightLowerLeg", -0.25, 0.5);
  return { id: "a", root: origin, bones, placement: null, clinical: null, motion: null, polygon: null,
    velocity: zero, angularVelocity: zero, frames: [], travel: [], limbs: [], layers: [], coverage: null,
    surfaces: [], bindings: [] };
}

function action(part: IHumanAction.Part, start: number = 1, end: number = 3): IHumanAction {
  const base = part.type === "stand" || (part.type === "ride" && part.props.posture === "stand")
    ? "standing" : "seated";
  return { parts: [part], row: {
    performer: "a", action: "ride", program: "trip", occurrence: { root: "ride", path: [], iterations: [] },
    role: null, overlay: null, entry: start, interval: { start, end }, entryBase: base, exitBase: base,
    defaults: [], variations: [], requested: undefined, decisive: null, events: [],
    instants: [{ name: "start", filmSecond: start }, { name: "end", filmSecond: end }],
  } };
}

function snapshot(...humans: IHumanAction[]): IPerformanceSnapshot {
  return { selection: { target: "performance", id: "trip" }, environment: undefined, groupContacts: [],
    performers: [], simulations: [], props: [], forces: [],
    timing: { interval: { start: 0, end: 3 }, humans, performers: ["a", "bike"], actions: humans.map(({ row }) => row),
      tracks: [], calls: [], cues: [], events: [], interactions: [] } };
}

test("admitted rides use the staged sets and only a missing glide foot reads the source order", () => {
  let reads = 0;
  const timing = { ...snapshot().timing, get performers() { ++reads; return ["a", "bike"]; } };
  const actors = new Set(["a", "bike"]);
  const props = new Set(["deck"]);
  function inspect(item: IHumanAction) { return checkCarrier(timing, props, actors, item, item.parts[0]!); }
  assert.equal(inspect(action({ type: "glide", props: { on: { type: "deck",
    feet: { left: { type: "site", site: "left" }, right: { type: "site", site: "right" } },
  } } })), undefined);
  assert.equal(reads, 0);
  const ride = action(astride);
  for (let i = 0; i < 128; ++i) assert.equal(inspect(ride), undefined);
  assert.equal(reads, 0);
  const failure = inspect(action({ type: "glide", props: { on: { type: "deck",
    feet: { left: { ...rests.left, entity: "deck" }, right: { ...rests.right, entity: "missing" } },
  } } }));
  assert.equal(failure?.errors[0]?.value, "missing");
  assert.deepEqual(failure?.errors[0]?.segments.slice(-4), ["on", "feet", "right", "entity"]);
  assert.equal(reads, 1);
});

function context(move?: (name: string, t: number, local: Frame) => Frame): IGoalContext {
  const sites: Map<string, Vector> = new Map([
    ["seat", { ...zero, y: 1 }], ["leftPeg", { ...zero, x: 0.25 }], ["rightPeg", { ...zero, x: -0.25 }],
    ["leftFlank", { x: 0.25, y: 0.75, z: 0 }], ["rightFlank", { x: -0.25, y: 0.75, z: 0 }],
    ["pedal", { x: 0.25, y: 0, z: 0.25 }],
  ]);
  return { rigs: new Map([["a", body]]), actors: new Set(["a", "bike"]), driven: new Map(),
    props: { declarations: [], sites: new Map() }, declarations: new Map(), terminal: 3,
    base(id, { filmSecond }) {
      if (id === "a") return rider();
      if (id !== "bike") return undefined;
      const t = filmSecond - 1;
      const root: Frame = { position: { ...zero, z: t }, rotation: origin.rotation };
      const frames: Reader.IFrame[] = Array.from(sites, ([name, position]): Reader.IFrame => {
        const local: Frame = { position, rotation: origin.rotation };
        const placed = Rigid.prepareCompose(root)(move ? move(name, t, local) : local);
        return { performer: id, type: "site", path: [name], world: Transform.of(placed.position, placed.rotation) };
      });
      return { ...rider(), id, root, frames, bones: null, velocity: { ...zero, z: 1 } };
    },
  };
}

test("a stopped transfer checks both sole projections once before arbitrary seeks", () => {
  const source = context();
  let reads = 0;
  const fixed: IGoalContext = { ...source, base(id, time) {
    if (id === "a") return source.base(id, time);
    ++reads;
    return { ...source.base(id, { filmSecond: 1 })!, velocity: zero };
  } };
  function crossing(mode: "mount" | "dismount", x: number): IHumanAction {
    const transfer = { mode, pivot: "left" as const, switchAt: "switch", line: { x, z: 0, heading: 90 },
      lift: 0.08, ...(mode === "dismount" && { stance: { x: 0, z: 0, heading: 0 } }) };
    const item = action({ type: "ride", props: { ...seated.props, feet: rests, transfer } });
    return { ...item, row: { ...item.row, entryBase: mode === "mount" ? "standing" : "seated",
      instants: [...item.row.instants, { name: "switch", filmSecond: 2 }] } };
  }
  for (const mode of ["mount", "dismount"] as const) {
    const valid = snapshot(crossing(mode, mode === "mount" ? -0.5 : 0.5));
    assert.ok(!prepareRide(valid, source).success);
    const split = prepareRide(snapshot(crossing(mode, 0)), fixed);
    assert.ok(!split.success && split.errors[0]?.segments.at(-1) === "line");
    const result = prepareRide(valid, fixed);
    assert.ok(result.success, JSON.stringify(result));
    const count = reads;
    const at = result.value.roots.get("a")!;
    for (let i = 0; i <= 128; ++i) {
      const instant = { filmSecond: 3 - i / 64 };
      assert.ok(at(instant).success);
      for (const goal of result.value.arms) assert.ok(goal.at(instant, rider()).success);
    }
    assert.equal(reads, count);
    assert.equal(result.value.contacts.length, 2);
    assert.equal(result.value.contacts.find((item) => item.part === "leftFoot")?.support.kind, "ground");
  }
  const leave = crossing("dismount", 0.5);
  const trip = snapshot(action(seated, 0, 1), leave);
  let riderReads = 0;
  const chained = prepareRide(trip, { ...fixed, base(id, instant) {
    if (id === "a") {
      ++riderReads;
      if (instant.filmSecond !== 0) return undefined;
    }
    return fixed.base(id, instant);
  } });
  assert.ok(chained.success);
  assert.equal(riderReads, 1);
  const sites = new Map(body.sites);
  sites.set("ballRight", { bone: "rightFoot", frame: { ...down, position: { ...zero, z: 0.25 } } });
  const staged = prepareRide(snapshot(crossing("mount", -0.5)), {
    ...fixed, rigs: new Map([["a", { ...body, sites, human: true }]]),
  });
  assert.ok(staged.success);
  const goal = staged.value.arms.find((track) => track.limb === "rightLeg")!;
  for (const filmSecond of [2, 1.5, 1, 1.5]) {
    const instant = { filmSecond };
    const root = staged.value.roots.get("a")!(instant);
    assert.ok(root.success && root.value);
    const sample = goal.at(instant, { ...rider(), root: root.value.root });
    assert.ok(sample.success && sample.value?.rotation && sample.value.contact);
    const target = sample.value;
    const point = Rigid.preparePoint({ position: target.point, rotation: sample.value.rotation })(sample.value.contact);
    assert.ok(vclose(point, { x: -0.25, y: filmSecond === 1.5 ? 0.08 : 0, z: (2 - filmSecond) / 4 }, tolerance));
    assert.equal(target.planted, filmSecond !== 1.5);
    if (filmSecond === 1.5) assert.ok(target.point.y > point.y);
    else assert.ok(nclose(target.point.y, point.y, tolerance));
  }
  const peg = { x: 0.25, y: 0.3, z: 0.25 };
  const raised = context((name, _, frame) => name === "leftPeg" ? { ...frame, position: peg } : frame);
  for (const mode of ["mount", "dismount"] as const) {
    const trial = prepareRide(snapshot(crossing(mode, mode === "mount" ? -0.5 : 0.5)), {
      ...fixed, rigs: new Map([["a", { ...body, sites, human: true }]]),
      base(id, instant) {
        if (id === "a") return fixed.base(id, instant);
        ++reads;
        return { ...raised.base(id, { filmSecond: 1 })!, velocity: zero };
      },
    });
    assert.ok(trial.success);
    const count = reads;
    const bearing = trial.value.contacts.find((c) => c.part === "leftFoot" && c.counterpart === "bike")!;
    assert.ok(bearing.start < bearing.end);
    const pivot = trial.value.arms.find((track) => track.limb === "leftLeg")!;
    for (let i = 32; i >= 0; --i) {
      const instant = { filmSecond: bearing.start + (bearing.end - bearing.start) * i / 32 };
      const root = trial.value.roots.get("a")!(instant);
      assert.ok(root.success && root.value);
      const sample = pivot.at(instant, { ...rider(), root: root.value.root });
      assert.ok(sample.success && sample.value?.rotation && sample.value.contact && sample.value.planted);
      const { point, rotation, contact } = sample.value;
      assert.ok(vclose(Rigid.preparePoint({ position: point, rotation })(contact), peg, tolerance));
      if (i === (mode === "mount" ? 0 : 32)) assert.ok(point.y > peg.y);
      // Seated 0.45 m above the peg, a flat foot would need 30 degrees of
      // ankle flexion. The heel rises until the ankle rests at its unloaded
      // 20 degree limit, where the knee closes the 0.25 m thigh.
      if (i === (mode === "mount" ? 32 : 0)) {
        const flexion = Rom.ANKLE_DORSIFLEXION.unloaded * Q.DEG2RAD;
        const knee = Rigid.preparePoint({ position: point, rotation })({
          x: 0, y: 0.5 * Math.cos(flexion), z: 0.5 * Math.sin(flexion) });
        const hip = Rigid.preparePoint(root.value.root)({ x: 0.25, y: 0.75, z: 0 });
        assert.ok(point.y > peg.y);
        assert.ok(nclose(V.distance(knee, hip), 0.25, 1e-12));
      }
    }
    assert.equal(reads, count);
  }
});

test("the seated approach binds two round handles, one saddle and one closure pose for all seeks", () => {
  const actor = rider();
  const bones = [...actor.bones!];
  for (const [name, x] of [["spine", 0], ["leftUpperArm", 0.2], ["rightUpperArm", -0.2],
    ["leftLowerArm", 0.5], ["rightLowerArm", -0.5], ["leftHand", 0.8], ["rightHand", -0.8]] as const) {
    bones[Index[name]] = { bone: name, localRotation: origin.rotation, worldRotation: origin.rotation,
      worldPosition: { x, y: name === "spine" ? 1.2 : 1.6, z: 0 } };
  }
  const sites = new Map(body.sites);
  sites.set("gripLeft", { bone: "leftHand", frame: down });
  sites.set("gripRight", { bone: "rightHand", frame: down });
  let reads = 0, poses = 0;
  const rig: IRig = { ...body, human: true, sites, measures: new Map([["thighRadius", 0.1]]),
    skeleton: { id: "rider", bones: [] }, resolve: () => { ++poses; return bones; } };
  const edge = saddleSocket(rig, bones, 0.2);
  assert.ok(edge && nclose(edge.position.z, 0.18, tolerance));
  assert.equal(saddleSocket(rig, bones, 0.02), undefined);
  const carrier: IRig = { ...body, saddleDepths: new Map([["seat", 0.2]]),
    roundHandles: new Set(["left", "right"]) };
  const ride = action({ type: "ride", props: { ...seated.props, feet: rests } });
  const plan = prepareHandlebars({
    row: ride.row, rigs: new Map([["a", rig], ["bike", carrier]]), times: new Map([["held", 2]]), arms: [],
    base: () => ({ ...actor, bones }), moving: () => false, resolve: () => assert.fail(),
    props: { declarations: [], sites: new Map(), carrier: (_, name) => {
      ++reads;
      return { rotation: origin.rotation, position: name === "seat" ? { ...zero, y: 0.65 }
        : { x: name === "left" ? 0.2 : -0.2, y: 1, z: 0.46 } };
    } },
  }, [...ride.parts, ...(["left", "right"] as const).map((side) => ({
    type: "gripOn" as const, props: { target: { ...seat, site: side }, side, time: "held", take: false },
  }))]);
  assert.ok(plan);
  const held = plan.at(2);
  const flexion = held[0]!.flexion;
  assert.ok(typeof flexion === "number" && flexion > 0 && flexion <= 80);
  assert.equal(plan.at(1)[0]!.flexion, 0);
  assert.equal(held.reduce((sum, item) => sum + (item.flexion ?? 0), 0), 0);
  for (let i = 256; i >= 0; --i) assert.equal(plan.at(2 + i / 256), held);
  assert.equal(reads, 3);
  assert.equal(poses, 1);
});

function prior(part: Reader.IContact["part"], point: string): Reader.IContact {
  return { performer: "a", action: "mount", part, kind: part.endsWith("Foot") ? "plant" : "bear",
    start: 0, end: 1, counterpart: null, support: { kind: "prop", subject: "bike", point } };
}

test("an offset rider follows a turning deck through a cut without re-binding at each seek", () => {
  let preparations: number = 0;
  const rotate = Q.prepareAxisAngle({ ...zero, y: 1 });
  const drives: IDrives = {
    crankRadius: () => undefined,
    has: (id) => id === "lift",
    station(id, name) {
      if (id !== "lift" || name !== "deck") return undefined;
      ++preparations;
      return ({ filmSecond }) => ({
        root: { position: { x: -1, y: filmSecond - 1, z: 0 }, rotation: rotate(90 * (filmSecond - 1)) },
        velocity: { ...zero, y: 1 }, angularVelocity: { ...zero, y: Math.PI / 2 },
      });
    },
    at: () => undefined, pose: () => undefined, bound: () => null,
  };
  const lift = { id: "lift", frame: origin, points: {}, fixed: true } as const;
  const input: IGoalContext = { ...context(), props: { drives, declarations: [lift], sites: new Map() },
    declarations: new Map([["lift", lift]]) };
  const deck = { type: "ride", props: { site: { type: "site", entity: "lift", site: "deck" },
    posture: "stand", share: 0 } } as const;
  const result = prepareRide(snapshot(action(deck, 2, 3), action(deck, 1, 2)), input);
  assert.ok(result.success);
  const at = result.value.roots.get("a")!;
  assert.equal(at({ filmSecond: 1, side: "left" }).value, null);
  const terminal = at({ filmSecond: 3 });
  assert.ok(terminal.success && terminal.value);
  assert.ok(vclose(terminal.value.root.position, { x: -2, y: 2, z: 0 }, tolerance));
  for (const side of ["right", "left", "right"] as const) {
    const mid = at({ filmSecond: 2, side });
    assert.ok(mid.success && mid.value?.velocity);
    assert.ok(vclose(mid.value.root.position, { x: -1, y: 1, z: -1 }, tolerance));
    assert.ok(vclose(mid.value.velocity, { x: -Math.PI / 2, y: 1, z: 0 }, tolerance));
  }
  assert.equal(preparations, 2);
  assert.equal(result.value.contacts.length, 4);
  assert.equal(at({ filmSecond: 3, side: "right" }).value, null);
});

test("only a spawn can establish two new plants from a measured deck plane", () => {
  const part = { type: "stand", props: { on: "bike", deck: "leftPeg", sway: 0 } } as const;
  const start = action(part, 0, 1);
  const ride = action({ type: "stand", props: { on: "bike", sway: 0 } });
  assert.deepEqual(rideSites([start, ride], "bike"), ["leftPeg"]);
  const result = prepareRide(snapshot(start, ride), context());
  assert.ok(result.success);
  assert.equal(result.value.contacts.length, 4);
  // Two feet in each of the two spans keep their place on the deck.
  assert.equal(result.value.arms.length, 4);
  for (const goal of result.value.arms) {
    const instant = { filmSecond: goal.start, side: "right" } as const;
    const held = goal.at(instant, { ...rider(), ...result.value.roots.get("a")!(instant).value! }).value!;
    assert.ok(held.planted && held.reach === "exact");
  }
  assert.ok(!prepareRide(snapshot(action(part)), context()).success);
  // The rider stands on a deck of any height.
  const raised = prepareRide(snapshot(start), context((_name, _time, local) =>
    ({ ...local, position: { ...local.position, y: 0.1 } })));
  assert.ok(raised.success);
  assert.ok(nclose(raised.value.roots.get("a")!({ filmSecond: 0, side: "right" }).value!.root.position.y, 0.1, tolerance));
});

test("standing on a carrier requires two distinct entered plants on the same deck", () => {
  const stand = action({ type: "stand", props: { on: "bike", sway: 0 } });
  const left = prior("leftFoot", "leftPeg");
  const right = prior("rightFoot", "leftPeg");
  for (const contacts of [[], [left], [left, left], [left, prior("rightFoot", "rightPeg")]])
    assert.ok(!prepareRide(snapshot(stand), context(), contacts).success);
  const result = prepareRide(snapshot(stand), context(), [left, right]);
  assert.ok(result.success);
  const end = result.value.roots.get("a")!({ filmSecond: 3 });
  assert.ok(end.success && end.value && nclose(end.value.root.position.z, 2, 0));
});

test("an astride rider bears on the named rests, and on the flanks that the thighs entered on", () => {
  const trip = snapshot(action(astride));
  const pegs = [prior("leftFoot", "leftPeg"), prior("rightFoot", "rightPeg")];
  const flanks = [prior("leftUpperLeg", "leftFlank"), prior("rightUpperLeg", "rightFlank")];
  const entered = [...pegs, ...flanks];
  // The ride names its rests, so the feet need not have entered on them.
  for (const contacts of [flanks, [...flanks, pegs[0]!, prior("rightFoot", "leftPeg")]]) {
    const result = prepareRide(trip, context(), contacts);
    assert.ok(result.success);
    assert.deepEqual(result.value.contacts.filter((c) => c.kind === "plant").map((c) =>
      [c.part, c.support.kind === "prop" && c.support.point]), [["leftFoot", "leftPeg"], ["rightFoot", "rightPeg"]]);
  }
  for (const count of [0, 1, 2]) {
    const result = prepareRide(trip, context(), [...pegs, ...flanks.slice(0, count)]);
    assert.ok(result.success);
    assert.equal(result.value.contacts.filter((c) => c.kind === "bear").length, count);
  }
  function without(missing: string) {
    const sites = new Map(body.sites);
    sites.delete(missing);
    return prepareRide(trip, { ...context(), rigs: new Map([["a", { ...body, sites }]]) }, entered);
  }
  for (const missing of ["seat", "soleLeft"]) assert.ok(!without(missing).success);
  const unmeasured = without("thighInnerRight");
  assert.ok(unmeasured.success);
  assert.deepEqual(unmeasured.value.contacts.filter((c) => c.kind === "bear").map((c) => c.part), ["leftUpperLeg"]);
  // A tilted peg turns the sole that lies on it. The sole points out of the foot.
  const tilt = Q.prepareAxisAngle({ ...zero, z: 1 })(30);
  const tilted = prepareRide(trip, context((name, _t, local) =>
    name === "rightPeg" ? { ...local, rotation: tilt } : local), entered);
  assert.ok(tilted.success);
  const flat = tilted.value.arms.find((goal) => goal.limb === "rightLeg")!
    .at({ filmSecond: 1, side: "right" }, rider()).value!;
  assert.ok(vclose(Q.rotateVector(flat.rotation!, { ...zero, y: 1 }), Q.rotateVector(tilt, { ...zero, y: 1 }), tolerance));
  const slid = prepareRide(trip, context((name, t, local) => name === "rightPeg"
    ? { ...local, position: { ...local.position, z: t } } : local), entered);
  assert.ok(slid.success);
  const moved = { filmSecond: 2, side: "right" } as const;
  const root = slid.value.roots.get("a")!(moved);
  assert.ok(root.success && root.value);
  const foot = slid.value.arms.find((goal) => goal.limb === "rightLeg")!.at(moved, { ...rider(), ...root.value }).value!;
  // One metre with the carrier and one along it.
  assert.ok(vclose(foot.point, { x: -0.25, y: 0, z: 2 }, tolerance));
  const result = prepareRide(trip, context(), entered);
  assert.ok(result.success && result.value.arms.length === 2);
  const end = result.value.roots.get("a")!({ filmSecond: 3 });
  assert.ok(end.success && end.value?.velocity && nclose(end.value.velocity.z, 1, 0));
  assert.ok(nclose(end.value.root.position.z, 2, 0));
});

test("a ball plant reads the moving pedal, independent of the carried saddle", () => {
  const plant: IHumanAction.Part = { type: "footPlant", props: {
    side: "left", point: "ball", target: { ...seat, site: "pedal" },
    track: "live", start: "start", end: "end", fall: 0,
  } };
  const ride: IHumanAction = { ...action(seated), parts: [seated, plant] };
  const clock = prepareMovementClock({ type: "vehicle",
    model: { type: "reference", target: "supplied-model", id: "rig" },
    guide: { type: "trajectory", trajectory: { kind: "timed", samples: [
      { time: 1, x: 0, z: 0 }, { time: 2, x: 0, z: 1 }, { time: 3, x: 0, z: 2 },
    ] } } });
  assert.ok(clock);
  const trip = snapshot(ride);
  const result = prepareRide({ ...trip, timing: { ...trip.timing,
    entities: [{ performer: "bike", action: "roll", clock, stop: 3 }] } },
    context((name, t, local) => name === "pedal"
    ? { ...local, position: { ...local.position, y: t / 4 } } : local));
  assert.ok(result.success);
  assert.deepEqual(rideSites([ride], "bike"), ["seat", "pedal"]);
  assert.equal(result.value.contacts.find((c) => c.part === "leftFoot")?.socket, "ball");
  const goal = result.value.arms[0]!;
  for (const filmSecond of [3, 1, 2, 3]) {
    const sample = result.value.roots.get("a")!({ filmSecond });
    assert.ok(sample.success && sample.value);
    const foot = goal.at({ filmSecond }, { ...rider(), ...sample.value });
    assert.ok(foot.success && foot.value?.rotation && foot.value.contact);
    const actual = Rigid.preparePoint({ position: foot.value.point, rotation: foot.value.rotation })(foot.value.contact);
    assert.ok(vclose(actual, { x: 0.25, y: (filmSecond - 1) / 4, z: filmSecond - 0.75 }, tolerance));
    assert.equal(sample.value.root.position.y, 0);
    assert.equal(sample.value.velocity, null);
  }
});

test("a root ride retains its entered seat and holds a prior ground plant in world space", () => {
  const trip = snapshot(action({ type: "ride", props: { ...seated.props, site: { type: "root", entity: "bike" } } }));
  const ground: Reader.IContact = { ...prior("leftFoot", "deck"), support: { kind: "ground", height: 0 } };
  const entered: Reader.IContact = { ...prior("seat", "seat"), kind: "seat" };
  assert.ok(!prepareRide(trip, context(), [ground]).success);
  const result = prepareRide(trip, context(), [entered, ground]);
  assert.ok(result.success);
  const end = result.value.roots.get("a")!({ filmSecond: 3 });
  assert.ok(end.success && end.value);
  const goal = result.value.arms[0]!.at({ filmSecond: 3 }, { ...rider(), ...end.value });
  assert.ok(goal.success && goal.value && nclose(goal.value.point.z, 0, tolerance));
  assert.ok(nclose(end.value.root.position.z, 2, tolerance));
  const lifted = prepareRide(trip, context((name, t, local) => name === "seat"
    ? { ...local, position: { ...local.position, y: 1 + t } } : local), [entered]);
  assert.ok(lifted.success);
  // The seat rises two metres in two seconds and takes the rider along.
  const top = lifted.value.roots.get("a")!({ filmSecond: 3 });
  assert.ok(top.success && top.value && nclose(top.value.root.position.y, 2, tolerance));
});

test("a seated ride with both feet admits omitted share while still refusing unsupported balance laws", () => {
  const machine = action({ type: "ride", props: { site: seat, posture: "seat", feet: rests } }, 0, 2);
  const ctx = context();
  const drives: IDrives = {
    crankRadius: () => undefined,
    station: () => undefined,
    has: (prop) => prop === "bike",
    at: () => undefined,
    pose: () => undefined,
    bound: () => null,
  };
  const drivenCtx: IGoalContext = {
    ...ctx,
    props: { ...ctx.props, drives },
  };
  const ok = prepareRide(snapshot(machine), drivenCtx);
  assert.ok(ok.success, JSON.stringify(ok));
});

test("a missing seat, rider cycle or unsupported balance law cannot publish a rigid ride", () => {
  for (const props of [{ site: { ...seat, site: "missing" } }, { site: { ...seat, entity: "a" } },
    { average: true }, { share: 1 }, { attitude: 1 }]) {
    const result = prepareRide(snapshot(action({ type: "ride", props: { ...seated.props, ...props } })), context());
    assert.ok(!result.success && result.errors[0]!.segments.length > 0);
  }
});
