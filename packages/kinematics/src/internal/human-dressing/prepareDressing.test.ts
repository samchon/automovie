import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalShape as Shape,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareCustody } from "../human-custody/prepareCustody";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { initialCustody } from "../performance/initialCustody";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { IRetainedProps } from "../performance/retainedProps";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { dressingSites } from "./dressingSites";
import { prepareDressing } from "./prepareDressing";
import { turnWearSeat } from "./turnWearSeat";

function frame(x: number, y: number, z: number): Frame {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function ball(radius: number): Shape {
  return { kind: "sphere", id: "solid", material: "felt", radius, transform: origin };
}

const origin: Frame = frame(0, 0, 0);
const rig: IRig = {
  parents: new Map([["head", null], ["rightHand", "rightLowerArm"], ["rightLowerArm", null]]),
  sites: new Map([
    ["gripRight", { bone: "rightHand", frame: frame(0, 0, 0.25) }],
    ["crown", { bone: "head", frame: frame(0, 0.25, 0) }],
  ]),
};
const props: IRetainedProps = {
  declarations: [{ id: "hat", frame: origin, points: {}, held: { subject: "a", side: "right", site: "brim" } }],
  sites: new Map([["hat", new Map([["brim", frame(0.5, 0, 0)], ["wear", frame(0, 0.25, 0)]])]]),
};
const interval = { start: 0, end: 6 };
const row: Reader.IAction = {
  performer: "a", action: "dress", program: "wardrobe", occurrence: { root: "dress", path: [], iterations: [] },
  role: null, overlay: null, entry: 0, interval: { start: 0, end: 4 }, entryBase: null, exitBase: null,
  defaults: [], variations: [], requested: undefined, decisive: null, events: [],
  instants: ["start", "ready", "seat", "release", "end"].map((name, filmSecond) => ({ name, filmSecond })),
};
const place = {
  type: "custodyPlace", props: {
    prop: "hat", via: "wear", side: "right", start: "start", time: "seat", holdEnd: "release", end: "end",
    setback: 0, retreat: 0.5,
    target: { type: "wear", on: { type: "site", entity: "b", site: "crown" }, offset: frame(0, 0.25, 0) },
  },
} as const;
const tip = {
  type: "gripOn", props: {
    target: { type: "site", entity: "hat", site: "brim" }, side: "right",
    time: "ready", release: "release", back: "end",
    stages: [{ type: "goal", start: "seat", goal: {
      effector: { type: "held", prop: "hat", site: "wear" }, align: "frame",
      target: { type: "world", transform: frame(0, 3, 0) },
    } }],
    place: { via: "wear", target: { type: "wear", on: { type: "site", site: "crown" },
      seat: { type: "worn", prop: "hat", site: "wear" } } },
  },
} as const;

function actor(id: string, instant: Reader.IInstant): Reader.ISubject {
  const root: Frame = id === "a" ? origin :
    { position: { x: instant.filmSecond, y: 0, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
  return { id, root, placement: null, motion: null, frames: [], clinical: null, polygon: null, coverage: null,
    velocity: null, angularVelocity: null, layers: [], bindings: [], surfaces: [], limbs: [], travel: [],
    bones: K.indexResolvedBones([
      { bone: "head", worldPosition: frame(0, 2, 0).position,
        worldRotation: origin.rotation, localRotation: origin.rotation },
      { bone: "rightLowerArm", worldPosition: frame(-1, 0, 0).position,
        worldRotation: origin.rotation, localRotation: origin.rotation },
      { bone: "rightHand", worldPosition: origin.position,
        worldRotation: origin.rotation, localRotation: origin.rotation },
    ]) };
}

function prepare(
  parts: IHumanAction.Part[],
  retained: IRetainedProps = props,
  override: Partial<IGoalContext> = {},
): ReturnType<typeof prepareDressing> {
  const rigs = new Map([["a", rig], ["b", rig]]);
  const initial = initialCustody(retained, rigs, interval);
  assert.ok(initial.success);
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "dress" }, environment: undefined, performers: [],
    props: retained.declarations, groupContacts: [], forces: [], simulations: [],
    timing: { interval, humans: [{ row, parts }], performers: ["a", "b"], actions: [row],
      tracks: [], calls: [], events: [], cues: [], interactions: [] },
  };
  return prepareDressing(snapshot, {
    props: retained, rigs, base: actor, terminal: interval.end, actors: new Set(rigs.keys()), driven: new Map(),
    declarations: new Map(retained.declarations.map((item) => [item.id, item])), custody: initial.value, ...override,
  });
}

function read(track: IGoalTrack, filmSecond: number): Goal {
  const instant: Reader.IInstant = { filmSecond, side: filmSecond === track.end ? "left" : "right" };
  const result = track.at(instant, actor(track.performer, instant));
  assert.ok(result.success && result.value);
  return result.value;
}

test("a symmetric seat turns the hand to its own shoulder and keeps its axis", () => {
  const seat = { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 1, w: 0 } };
  const grip = { x: 1, y: 0, z: 0 };
  // Only the part of the way to the shoulder that is square to the axis counts.
  const round = turnWearSeat(seat, grip, { x: 1, y: 1, z: 4 }, "round");
  assert.ok(vclose(Rigid.preparePoint(round)(grip), { x: 1, y: 2, z: 4 }));
  const right = turnWearSeat(seat, grip, { x: 3, y: 1, z: 4 }, "half");
  const left = turnWearSeat(seat, grip, { x: -1, y: 1, z: 4 }, "half");
  assert.ok(vclose(Rigid.preparePoint(right)(grip), { x: 2, y: 2, z: 3 }));
  assert.ok(vclose(Rigid.preparePoint(left)(grip), { x: 0, y: 2, z: 3 }));
  for (const pose of [round, right, left])
    assert.ok(vclose(Rigid.preparePoint(pose)({ x: 0, y: 1, z: 0 }), { x: 1, y: 1, z: 3 }));
});

test("the wearer moves under the placing hand until release and then carries the socket independently", () => {
  const result = prepare([place]);
  assert.ok(result.success);
  const { arms, custody, contacts } = result.value;
  const transport = arms[0]!;
  assert.equal(transport.held, "hat");
  assert.equal(contacts[0]?.performer, "b");
  assert.equal(contacts[0]?.part, "head");
  assert.equal(contacts[0]?.start, 2);
  assert.equal(custody[0]?.interval.end, 3);
  assert.equal(custody[1]?.interval.start, 3);
  assert.equal(custody[1]?.bone, "head");
  for (const time of [3, 2, 2.5, 2]) {
    const goal = read(transport, time);
    assert.ok(vclose(goal.point, frame(time - 0.5, 2.25, 0.25).position, 0));
  }
  assert.ok(vclose(read(arms[1]!, 4).point, frame(2.5, 2.75, 0.25).position, 0));
  const reader = preparePerformanceReader({
    actions: [row], cues: [], contacts, custody, events: [], interactions: [], simulations: [],
  }, interval, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: [], shapes: [], effects: [], inHand: [], flights: [], groupContacts: [],
  } }), undefined, { ...props, terminal: interval.end, carrier(id, name, instant) {
    if (name === "gripRight") {
      const goal = read(transport, instant.filmSecond);
      assert.ok(goal.rotation);
      return Rigid.prepareCompose({ position: goal.point, rotation: goal.rotation })(frame(0, 0, 0.25));
    }
    const body = actor(id, instant);
    const local = name && rigSite(rig, body.bones!, name);
    return local ? Rigid.prepareCompose(body.root)(local) : undefined;
  } });
  for (const side of ["left", "right"] as const) {
    const site = reader.prop("hat", { filmSecond: 3, side }, "wear");
    assert.ok(site.success && vclose(site.value.position, frame(3, 2.5, 0).position, 0));
  }
  const late = reader.prop("hat", { filmSecond: 6 }, "wear");
  assert.ok(late.success && vclose(late.value.position, frame(6, 2.5, 0).position, 0));
});

test("a brim pickup follows its staged lift, restores the original socket and returns the empty hand", () => {
  const result = prepare([tip], { ...props, declarations: [{ id: "hat", frame: origin, points: {},
    worn: { subject: "a", bone: "head", offset: frame(0, 0.25, 0) } }] });
  assert.ok(result.success);
  const { arms, contacts, custody, holds } = result.value;
  assert.deepEqual(custody.map(({ site, interval: span }) => [site, span.start, span.end]),
    [["head", 0, 1], ["gripRight", 1, 3], ["head", 3, 6]]);
  assert.deepEqual(contacts.map(({ kind, start, end }) => [kind, start, end]), [["bear", 3, 6]]);
  assert.deepEqual(holds.map(({ prop, performer, grips }) => [prop, performer, grips.map(({ side, start, end }) => [side, start, end])]),
    [["hat", "a", [["right", 1, 3]]]]);
  assert.ok(vclose(read(arms[0]!, 1).point, frame(0.5, 2.25, -0.25).position, 0));
  assert.ok(vclose(read(arms[1]!, 2).point, frame(0.5, 2.75, -0.25).position, 0));
  assert.ok(vclose(read(arms[1]!, 3).point, frame(0.5, 2.25, -0.25).position, 0));
  assert.ok(vclose(read(arms[2]!, 4).point, origin.position, 0));
});

test("an explicit straight setback reaches the socket along the destination normal", () => {
  const result = prepare([{ type: "custodyPlace", props: { ...place.props, setback: 0.5,
    stages: [{ type: "goal", start: "ready", goal: {
      effector: { type: "held", prop: "hat" }, align: "frame",
      target: { type: "world", transform: { position: frame(1.5, 2.75, 0).position,
        rotation: { x: 0, y: 1, z: 0, w: 0 } } },
    } }],
  } }]);
  assert.ok(result.success);
  const transport = result.value.arms[0]!;
  assert.ok(vclose(read(transport, 1.5).point, frame(1.5, 2.75, 0.25).position, 0));
  assert.ok(vclose(read(transport, 1.75).point, frame(1.5, 2.5, 0.25).position, 0));
});

test("a segment seat stays in the selected bone frame and its child fixes the span", () => {
  const result = prepare([{ type: "custodyPlace", props: { ...place.props,
    target: { type: "wear", on: { type: "segment", entity: "b", link: "rightLowerArm", share: 0.25 },
      offset: origin },
  } }]);
  assert.ok(result.success);
  const worn = result.value.custody[1]!;
  assert.equal(worn.bone, "rightLowerArm");
  assert.ok(vclose(worn.frame.position, frame(0.25, -0.25, 0).position, 0));
});

test("a transfer requires unambiguous custody, ordered instants and a measured seat", () => {
  const p = place.props;
  for (const part of [
    { ...p, side: "left" }, { ...p, holdEnd: "ready" }, { ...p, via: "absent" },
    { ...p, target: { ...p.target, seat: { type: "world", transform: origin } } },
    { ...p, bond: { to: { type: "link", entity: "b", link: "rightHand" }, length: -1 } },
    { ...p, setback: -1 }, { ...p, retreat: 1, end: "release" },
  ] as const) assert.equal(prepare([{ type: "custodyPlace", props: part }]).success, false);
  assert.equal(prepare([place], props, { custody: [] }).success, false);
  assert.equal(prepare([place, place]).success, false);
  assert.equal(prepare([tip]).success, false);
  assert.equal(prepare([place], props, {
    driven: new Map([["b", new Map([["head", [{ start: 2.25, end: 2.5 }]]])]]),
  }).success, false);
});

test("a tie joins the seated socket to its far bone from the first bearing for as long as the prop is worn", () => {
  const result = prepare([{ type: "custodyPlace", props: { ...place.props,
    bond: { to: { type: "link", entity: "b", link: "rightHand" }, length: 1 } } }]);
  assert.ok(result.success);
  assert.equal(result.value.ties.length, 1);
  const { from, to, ...tie } = result.value.ties[0]!;
  assert.deepEqual(tie, { prop: "hat", length: 1, start: 2, end: 6 });
  assert.deepEqual([from.performer, from.bone, to.performer, to.bone], ["b", "head", "b", "rightHand"]);
  // The seat lies its authored quarter metre above the crown, which is as far above the head.
  assert.ok(vclose(from.local, { x: 0, y: 0.5, z: 0 }));
  assert.ok(vclose(to.local, { x: 0, y: 0, z: 0 }));
});

test("an unresolved opening, shell and closure each report their own material requirement", () => {
  const thumb = { type: "site", entity: "zip", site: "thumb" } as const;
  const finger = { ...thumb, site: "finger" };
  const pull = { pull: [thumb, finger], articulation: "slider" } as const;
  const result = prepare([
    { type: "reachThread", props: { limb: "leftArm", garment: "shirt", opening: "sleeve",
      times: { opening: "ready", clear: "seat" } } },
    { type: "reachOverHead", props: { prop: "missingHat", wear: "wear",
      times: { lifted: "ready", placed: "seat", release: "release" } } },
    { type: "handFasten", props: { side: "right", start: "start", time: "ready", holdEnd: "seat",
      fastener: { type: "zip", ...pull } } },
    { type: "handSeparatingZip", props: { side: "right", direction: "close", pull,
      pin: { ...pull, articulation: "pin" }, dock: "dock", mouth: "mouth", seat: "seat",
      start: "start", first: "ready", transfer: "seat", finish: "release" } },
  ]);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments.at(-1)), ["opening", "prop", "fastener", "dock"]);
});

test("reachOverHead lifts a held helmet above the crown, seats it on the head, and transfers custody", () => {
  const result = prepare([
    { type: "reachOverHead", props: {
      prop: "hat", wear: "wear", direction: "on",
      times: { lifted: "ready", placed: "seat", release: "release" },
    } },
  ], { ...props, participants: new Map([["hat", { subject: "hat", frame: origin, points: {}, shapes: [ball(0.25)] }]]) });
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const { arms, custody, contacts } = result.value;
  assert.equal(custody[0]?.interval.end, 3);
  assert.equal(custody[1]?.bone, "head");
  assert.equal(custody[1]?.interval.start, 3);
  assert.equal(custody[1]?.interval.end, 6);
  assert.equal(contacts[0]?.kind, "bear");
  assert.equal(contacts[0]?.part, "head");
  assert.equal(contacts[0]?.region, "crown");
  // The hat hangs a quarter metre above its wear site and reaches as far down as that site,
  // so over the crown it stands higher than on it by the clearance alone.
  const liftedGoal = read(arms[0]!, 1);
  const seatedGoal = read(arms[0]!, 2);
  assert.ok(nclose(liftedGoal.point.y - seatedGoal.point.y, Film.FILM_SELF));
});

test("an overhead wearable without a solid has no measured clearance", () => {
  const result = prepare([{ type: "reachOverHead", props: { prop: "hat", wear: "wear",
    times: { lifted: "ready", placed: "seat", release: "release" } } }]);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments.at(-1)), ["prop"]);
});

test("reachOverHead neckLoop places a medal over a partner's crown onto the nape and releases", () => {
  const napeRig: IRig = {
    parents: new Map([["chest", null], ["head", "chest"], ["rightHand", "rightLowerArm"], ["rightLowerArm", null]]),
    sites: new Map([
      ["gripRight", { bone: "rightHand", frame: frame(0, 0, 0.25) }],
      ["crown", { bone: "head", frame: frame(0, 0.25, 0) }],
      ["nape", { bone: "chest", frame: frame(0, 0.1, -0.05) }],
    ]),
  };
  const rigs = new Map([["a", napeRig], ["b", napeRig]]);
  const loopProps: IRetainedProps = {
    declarations: [{ id: "medal", frame: origin, points: {}, held: { subject: "a", side: "right", site: "holdRight" } }],
    sites: new Map([["medal", new Map([["holdRight", frame(0.15, 0, 0)], ["wear", frame(0, 0.12, 0)]])]]),
    participants: new Map([["medal", { subject: "medal", frame: origin, points: {}, shapes: [ball(0.12)] }]]),
  };
  const initial = initialCustody(loopProps, rigs, interval);
  assert.ok(initial.success);
  const loopActor = (id: string, instant: Reader.IInstant): Reader.ISubject => ({
    ...actor(id, instant),
    bones: K.indexResolvedBones([
      { bone: "chest", worldPosition: frame(0, 1.5, 0).position,
        worldRotation: origin.rotation, localRotation: origin.rotation },
      { bone: "head", worldPosition: frame(0, 2, 0).position,
        worldRotation: origin.rotation, localRotation: origin.rotation },
      { bone: "rightLowerArm", worldPosition: frame(-1, 0, 0).position,
        worldRotation: origin.rotation, localRotation: origin.rotation },
      { bone: "rightHand", worldPosition: origin.position,
        worldRotation: origin.rotation, localRotation: origin.rotation },
    ]),
  });
  const entered = initial.value;
  function award(side: "left" | "right") {
    const snapshot: IPerformanceSnapshot = {
      selection: { target: "performance", id: "award" }, environment: undefined, performers: [],
      props: loopProps.declarations, groupContacts: [], forces: [], simulations: [],
      timing: { interval, humans: [{ row, parts: [{
        type: "reachOverHead",
        props: { type: "neckLoop", prop: "medal", partner: "b", side,
          times: { lifted: "ready", placed: "seat", release: "release" } },
      }] }], performers: ["a", "b"], actions: [row], tracks: [], calls: [], events: [], cues: [], interactions: [] },
    };
    return prepareDressing(snapshot, {
      props: loopProps, rigs, base: loopActor, terminal: interval.end, actors: new Set(["a", "b"]), driven: new Map(),
      declarations: new Map(loopProps.declarations.map((item) => [item.id, item])), custody: entered,
    });
  }
  const empty = award("left");
  assert.ok(!empty.success && empty.errors[0]?.segments.at(-1) === "side");
  const result = award("right");
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  assert.equal(result.value.custody[1]?.carrier, "b");
  assert.equal(result.value.custody[1]?.bone, "chest");
  assert.equal(result.value.contacts[0]?.region, "nape");
  // The lowest point of the loop clears the crown at 2.25 m, and the hand holds it at its middle height.
  const liftedGoal = read(result.value.arms[0]!, 1);
  assert.ok(nclose(liftedGoal.point.y, 2.25 + 0.12 + Film.FILM_SELF));
});

test("the placement releases the first grip before the next action checks the free hand", () => {
  const rigs = new Map([["a", rig], ["b", rig]]);
  const initial = initialCustody(props, rigs, interval);
  assert.ok(initial.success);
  const next = { ...row, action: "open", entry: 4, interval: { start: 4, end: 6 } };
  const entered = initial.value;
  function dress(partner: string | undefined) {
    return prepareCustody({
      selection: { target: "performance", id: "dress" }, environment: undefined, performers: [],
      props: props.declarations, groupContacts: [], forces: [], simulations: [],
      timing: { interval, performers: ["a", "b"], actions: [row, next],
        tracks: [], calls: [], events: [], cues: [], interactions: [],
        humans: [{ row, parts: [place] }, { row: next, parts: [
          { type: "entered", props: { require: { partner: [{ partner }], free: ["right"] } } },
        ] }] },
    }, props, rigs, entered, actor);
  }
  const dressed = dress("b");
  assert.deepEqual(dressed.refusals, []);
  assert.deepEqual(dressed.value.custody.map((item) => [item.carrier, item.interval.start, item.interval.end]),
    [["a", 0, 3], ["b", 3, 6]]);
  assert.equal(dressed.value.goals?.[0]?.held, "hat");
  for (const partner of ["a", undefined, "missing"])
    assert.deepEqual(dress(partner).refusals.map(({ action }) => action), ["open"]);
});

test("a directional wearable without declared round symmetry is never spun 180 degrees", () => {
  const directionalProps: IRetainedProps = {
    ...props,
    participants: new Map([["hat", {
      subject: "hat", frame: origin, points: {},
      affordances: [{ id: "wear", kind: "handle", symmetry: "none", grip: "precision", extent: null,
        frame: Transform.identity() }],
    }]]),
  };
  const directWear = {
    type: "custodyPlace" as const,
    props: {
      prop: "hat", via: "wear", side: "right" as const, start: "start", time: "seat", holdEnd: "release", end: "end",
      setback: 0, retreat: 0.5,
      target: { type: "wear" as const, on: { type: "site" as const, entity: "b", site: "crown" } },
    },
  };
  const placed = prepare([directWear], directionalProps);
  assert.ok(placed.success);
  // Without round symmetry, wear orientation stays at exact opposed crown rotation (never spun 180 degrees).
  const worn = placed.value.custody[1]!;
  assert.ok(nclose(Math.abs(worn.frame.rotation.z), 1, 1e-12));
});

test("dressingSites requests wearer crown/nape and dresser grip sites for reachOverHead", () => {
  const helmet = dressingSites([{
    row: { ...row, performer: "a" },
    parts: [{
      type: "reachOverHead",
      props: { prop: "helmet", wear: "wear", partner: "b", times: { lifted: "seat", placed: "release", release: "end" } },
    }],
  }], "b");
  assert.ok(helmet.sites.has("crown"));
  assert.ok(!helmet.sites.has("nape"));

  const dresser = dressingSites([{
    row: { ...row, performer: "a" },
    parts: [{
      type: "reachOverHead",
      props: { prop: "helmet", wear: "wear", partner: "b", times: { lifted: "seat", placed: "release", release: "end" } },
    }],
  }], "a");
  assert.ok(dresser.sites.has("gripLeft"));
  assert.ok(dresser.sites.has("gripRight"));

  const neckLoop = dressingSites([{
    row: { ...row, performer: "a" },
    parts: [{
      type: "reachOverHead",
      props: { type: "neckLoop", prop: "medal", partner: "a", times: { lifted: "seat", placed: "release", release: "end" } },
    }],
  }], "a");
  assert.ok(neckLoop.sites.has("crown"));
  assert.ok(neckLoop.sites.has("nape"));
  assert.ok(neckLoop.sites.has("gripLeft"));
  assert.ok(neckLoop.sites.has("gripRight"));
});

