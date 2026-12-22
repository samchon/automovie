import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { initialCustody } from "../performance/initialCustody";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { prepareFlights } from "../projectile-flight/prepareFlights";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IRig, Rigs } from "../performance/retainedRigs";
import type { ICustodyPlan } from "./ICustodyPlan";
import { prepareCustody } from "./prepareCustody";
import { prepareCarrySocket } from "./prepareCarrySocket";
import { transverseGrip } from "./transverseGrip";

type Shared = Extract<IHumanAction.Part, { type: "custodyShare" }>["props"];

function frame(x: number, y: number, z: number): Frame {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

const origin: Frame = frame(0, 0, 0);

test("a transverse power grip stays tangent to the cylinder for either direction of its axis", () => {
  const handle = { position: { x: -0.15, y: 0.106, z: 0.31 },
    rotation: Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90) };
  const radius = 0.0325;
  for (const sign of [1, -1]) for (const angle of [0, 145, -90]) {
    const grip = Rigid.prepareRelative(handle)(transverseGrip(handle, 2 * radius, sign, angle));
    const normal = Q.rotateVector(grip.rotation, { x: 0, y: 1, z: 0 });
    const shaft = Q.rotateVector(grip.rotation, { x: 0, y: 0, z: 1 });
    // Two unit quaternion products and a cancellation of the common origin.
    assert.ok(vclose(shaft, { x: sign, y: 0, z: 0 }, 16 * Number.EPSILON));
    assert.ok(vclose(grip.position, V.scale(normal, -radius), 16 * Number.EPSILON));
  }
});
const rigs: Rigs = new Map([["a", {
  parents: new Map(), sites: new Map([
    ["gripLeft", { bone: "leftHand" as const, frame: origin }],
    ["gripRight", { bone: "rightHand" as const, frame: origin }],
    ["middleTipRight", { bone: "rightHand" as const, frame: frame(0, -0.18, 0) }],
  ]),
}]]);
const props: IRetainedProps = {
  declarations: [{ id: "box", points: {}, frame: frame(0, 1, 1) }],
  sites: new Map([["box", new Map([
    ["L", frame(0.25, 0, 0)], ["R", frame(-0.25, 0, 0)], ["foot", frame(0, -0.5, 0)],
  ])]]),
};

function actor(second: number): Reader.ISubject {
  const root = frame(0, 0, Math.min(1, Math.max(0, second - 3)));
  return {
    id: "a", root, placement: null, frames: [], motion: null, clinical: null, polygon: null,
    velocity: null, angularVelocity: null, surfaces: [], bindings: [], travel: [], limbs: [],
    layers: [], coverage: null,
    bones: K.indexResolvedBones([
      { bone: "rightUpperArm", worldPosition: frame(-0.2, 1.4, 0).position,
        worldRotation: origin.rotation, localRotation: origin.rotation },
      { bone: "rightHand", worldPosition: frame(-0.25, 1, 0).position,
        worldRotation: origin.rotation, localRotation: origin.rotation },
      { bone: "leftHand", worldPosition: frame(0.25, 1, 0).position,
        worldRotation: origin.rotation, localRotation: origin.rotation },
    ]),
  };
}

function action(
  name: string, start: number, end: number, parts: IHumanAction.Part[], marks: Record<string, number> = {},
): IHumanAction {
  return { parts, row: {
    performer: "a", action: name, program: name, occurrence: { root: name, path: [], iterations: [] },
    role: null, overlay: null, entry: start, interval: { start, end }, decisive: null,
    requested: undefined, entryBase: null, exitBase: null, defaults: [], variations: [], events: [],
    instants: Object.entries({ start, ...marks, end }).map(([name, filmSecond]) => ({ name, filmSecond })),
  } };
}

function prepare(
  humans: IHumanAction[], retained: IRetainedProps = props, bodies: Rigs = rigs, reads: number[] = [],
  supports: readonly Reader.IContact[] = [],
  station?: Parameters<typeof prepareCustody>[7],
) {
  const interval = { start: 0, end: 8 };
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "stage" }, environment: undefined,
    performers: [], props: retained.declarations, groupContacts: [], forces: [], simulations: [],
    timing: {
      humans, interval, performers: ["a"], actions: humans.map(({ row }) => row),
      calls: [], events: [], cues: [], interactions: [], tracks: [],
    },
  };
  const initial = initialCustody(retained, bodies, interval);
  assert.ok(initial.success);
  const { value, refusals } = prepareCustody(snapshot, retained, bodies, initial.value, (_, instant) => {
    reads.push(instant.filmSecond);
    return actor(instant.filmSecond);
  }, supports, false, station);
  return { value, refusals, success: refusals.length === 0, errors: refusals.flatMap(({ errors }) => errors) };
}

function hand(plan: ICustodyPlan, side: Side, second: number, left = false): Frame {
  const rows = plan.arms.filter((a) => a.side === side && (left
    ? a.start < second && second <= a.end : a.start <= second && second < a.end));
  assert.equal(rows.length, 1);
  const [row] = rows;
  let posed = actor(second);
  if (row!.follows) {
    // A following hand finds the prop in the leading one, which the solve has brought to its goal.
    const lead = `${row!.follows}Hand` as const;
    const goal = Rigid.prepareRelative(posed.root)(hand(plan, row!.follows, second, left));
    posed = { ...posed, bones: posed.bones!.map((bone) => bone?.bone === lead
      ? { ...bone, worldPosition: goal.position, worldRotation: goal.rotation } : bone) };
  }
  const target = row!.at({ filmSecond: second, side: left ? "left" : "right" }, posed);
  assert.ok(target);
  return target;
}

test("two faulty actions are both refused, and the sound ones around them keep the prop", () => {
  const { value, refusals } = prepare([pickup,
    action("lost", 2, 3, [{ type: "custodyCarry", props: { prop: "absent", sides: ["right"], start: "start", end: "end" } }]),
    action("twist", 3, 4, [{ type: "custodyRegrip", props: { prop: "box", side: "right",
      move: { type: "twist", axis: "absent", angle: 90 }, start: "start", end: "end" } }]),
    { ...secondHand, row: { ...secondHand.row, action: "join", entry: 4, interval: { start: 4, end: 5 },
      instants: [{ name: "start", filmSecond: 4 }, { name: "end", filmSecond: 5 }] } }]);
  assert.deepEqual(refusals.map(({ performer, action: name, entry, errors }) => [performer, name, entry, errors[0]?.kind]),
    [["a", "lost", 2, "reference"], ["a", "twist", 3, "affordance"]]);
  assert.deepEqual(value.custody.map(({ prop, interval }) => [prop, interval]), [["box", { start: 1, end: 8 }]]);
  assert.ok(value.arms.some(({ action: name, side }) => name === "join" && side === "left"));
});

test("an action that works with the prop of a refused one names it", () => {
  const broken = { ...pickup, parts: pickup.parts.map((part): IHumanAction.Part => part.type === "gripOn"
    ? { ...part, props: { ...part.props, target: { type: "site", entity: "box", site: "absent" } } } : part) };
  const { refusals } = prepare([broken, action("hold", 2, 3, [{ type: "custodyCarry",
    props: { prop: "box", sides: ["right"], start: "start", end: "end" } }])]);
  assert.deepEqual(refusals.map(({ action: name }) => name), ["take", "hold"]);
  assert.equal(refusals[1]!.errors.at(-1)?.expected, "the refused action take of a");
});

test("a held bearing advances by its tip and loads only after settling", () => {
  const effector = { type: "held", prop: "box", site: "foot" } as const;
  function run(share: number, reads: number[], retained: IRetainedProps = props, bodies: Rigs = rigs) {
    return prepare([action("brace", 0, 3, [{
      type: "support", props: { ends: "standing", contacts: [
        { effector: { type: "foot", side: "left" } },
        { effector, end: "close", lift: 0.125 },
        { effector, start: "plant", lift: 0.125, load: { start: "load", share },
          target: { type: "offset", axes: "world", transform: frame(0, 0, 0.25),
            of: { type: "site", entity: "box", site: "foot" } } },
      ] },
    }, {
      type: "gripOn", props: { side: "right", time: "close", take: true,
        target: { type: "site", entity: "box", site: "R" } },
    }], { close: 1, plant: 2, load: 2.5 })], retained, bodies, reads);
  }
  const reads: number[] = [];
  const result = run(0.25, reads);
  assert.ok(result.success);
  const count: number = reads.length;
  for (const time of [3, 2, 2.75, 1.5, 2.5]) {
    const point = hand(result.value, "right", time, time === 3).position;
    // Binary fractional tips and offsets, rigid frame round-off in metres.
    assert.ok(vclose(point, frame(-0.25, time === 1.5 ? 1.125 : 1, time === 1.5 ? 1.125 : 1.25).position, 1e-12));
  }
  assert.equal(reads.length, count);
  assert.deepEqual(result.value.contacts.filter((c) => c.kind === "grip").map((c) => [c.start, c.end, c.load]),
    [[1, 2.5, undefined], [2.5, 3, 0.25]]);
  for (const invalid of [NaN, 0, 1]) assert.ok(!run(invalid, []).success);
  const bar: IRetainedProps = { ...props, participants: new Map([["box", {
    subject: "box", frame: frame(0, 1, 1), points: {}, affordances: [{
      id: "R", kind: "handle", symmetry: "round", aperture: 0.04, extent: null,
      frame: { translation: frame(-0.25, 0, 0).position, rotation: origin.rotation, scale: { x: 1, y: 1, z: 1 } },
    }],
  }]]) };
  const bodies: Rigs = new Map([["a", { parents: new Map(), human: true, sites: new Map([
    ["gripRight", { bone: "rightHand", frame: origin }],
    ["palmRight", { bone: "rightHand", frame: frame(0, -0.01, 0) }],
  ]) }]]);
  const tangent = run(0.25, [], bar, bodies);
  assert.ok(tangent.success);
  // The facing palm lies 10 mm above the socket and one radius above the axis.
  for (const t of [1, 2.75, 1.5])
    assert.ok(nclose(hand(tangent.value, "right", t).position.y, (t === 1.5 ? 1.125 : 1) + 0.01, 1e-12));
});

const pickup: IHumanAction = action("take", 0, 2, [{
  type: "gripOn", props: {
    target: { type: "site", entity: "box", site: "R" }, side: "right", time: "close", take: true,
    stages: [{ type: "goal", start: "end", goal: {
      effector: { type: "held", prop: "box" }, track: "frozen",
      target: { type: "offset", of: { type: "root", entity: "box" },
        axes: "world", transform: frame(0, 1, 0) },
    } }],
  },
}], { close: 1 });
const secondHand: IHumanAction = action("join", 2, 3, [{
  type: "gripOn", props: {
    target: { type: "site", entity: "box", site: "L" }, side: "left", time: "end", take: true,
  },
}]);
const carry: IHumanAction = action("carry", 3, 4, [{
  type: "custodyCarry", props: { prop: "box", sides: ["left", "right"], start: "start", end: "end" },
}]);
const place: IHumanAction = action("deposit", 4, 7, [{
  type: "custodyPlace", props: {
    prop: "box", side: "right", via: "foot", target: { type: "rest", on: { type: "world", transform: frame(0, 0, 2) } },
    start: "start", time: "settle", holdEnd: "release", end: "end", setback: 0, retreat: 0.25,
    support: { side: "left", site: "L", freedom: { type: "fixed" }, end: "release" },
  },
}], { settle: 5, release: 6 });

test("mounting hands off the held socket to the carrier without a gap", () => {
  const rack = { id: "rack", points: {}, frame: frame(0, 0, 1) };
  const retained: IRetainedProps = {
    declarations: [...props.declarations, rack],
    sites: new Map([...props.sites, ["rack", new Map([["slot", frame(0, 1, 0)]])]]),
  };
  const mount = action("mount", 2, 5, [{ type: "custodyPlace", props: {
    prop: "box", side: "right", via: "foot", target: { type: "mount", entity: "rack", site: "slot" },
    start: "start", time: "seat", end: "end", setback: 0, retreat: 0.1,
  } }], { seat: 4 });
  const result = prepare([pickup, mount], retained);
  assert.ok(result.success);
  const [held, mounted] = result.value.custody;
  assert.equal(held!.interval.end, 4);
  assert.equal(mounted!.interval.start, 4);
  assert.equal(mounted!.carrier, "rack");
  assert.equal(mounted!.site, "slot");
  assert.ok(nclose(mounted!.frame.position.y, 0.5, 1e-12));
  assert.equal(result.value.placed("box", { filmSecond: 6 }), null);
  assert.ok(!prepare([pickup, mount]).success);
});

test("a prop waits in front of a mounted socket while what carries the socket rests", () => {
  const retained: IRetainedProps = {
    declarations: [...props.declarations, { id: "rack", points: {}, frame: frame(0, 0, 1) },
      { id: "hub", points: {}, frame: frame(0, 1, 1), mounted: { prop: "rack", point: "slot", offset: origin } }],
    sites: new Map([...props.sites, ["rack", new Map([["slot", frame(0, 1, 0)]])], ["hub", new Map([["axle", origin]])]]),
  };
  const axle = { type: "site", entity: "hub", site: "axle" } as const;
  const result = prepare([pickup, action("seat", 2, 5, [{ type: "custodyPlace", props: {
    prop: "box", side: "right", via: "foot", target: { type: "mount", entity: "hub", site: "axle" },
    stages: [{ type: "goal", start: "near", end: "ready", goal: { effector: { type: "held", prop: "box", site: "foot" },
      target: { type: "offset", of: axle, transform: frame(0, 0, -0.5) }, align: "frame" } }],
    start: "start", time: "seat", end: "end", setback: 0, retreat: 0.1,
  } }], { near: 3, ready: 3.5, seat: 4 })], retained);
  assert.ok(result.success, JSON.stringify(result.errors));
  // The socket stands at (0, 1, 1). The box's foot is half a metre below its middle, and the handle a quarter to the right.
  for (const [second, z] of [[3, 0.5], [3.25, 0.5], [3.5, 0.5], [4, 1]] as const)
    assert.ok(vclose(hand(result.value, "right", second, true).position, { x: -0.25, y: 1.5, z }, 1e-12));
});

test("the two handles follow one carried pose until both hands leave the supported box", () => {
  const reads: number[] = [];
  const result = prepare([pickup, secondHand, carry, place], props, rigs, reads);
  assert.ok(result.success);
  const plan = result.value;
  const count = reads.length;
  assert.equal(plan.custody.length, 1);
  assert.deepEqual(plan.custody[0]!.interval, { start: 1, end: 6 });
  assert.ok(nclose(plan.custody[0]!.frame.position.x, 0.25, 1e-12));
  assert.equal(plan.contacts.filter((c) => c.end === 6).length, 2);
  assert.ok(vclose(plan.placed("box", { filmSecond: 8 })!.position, { x: 0, y: 0.5, z: 2 }, 1e-12));
  assert.equal(plan.placed("box", { filmSecond: 6, side: "left" }), null);
  assert.ok(nclose(plan.placed("box", { filmSecond: 6 })!.position.y, 0.5, 1e-12));
  assert.ok(nclose(hand(plan, "right", 1.5).position.y, 1.5, 1e-12));
  assert.ok(nclose(hand(plan, "left", 6.5).position.y, 0.625, 1e-12));
  for (const second of [5.75, 3.5, 4, 5, 3.5]) {
    const a = hand(plan, "left", second).position;
    const b = hand(plan, "right", second).position;
    assert.ok(nclose(a.x - b.x, 0.5, 1e-12));
    assert.ok(nclose(a.z, second === 3.5 ? 1.5 : 2, 1e-12));
    assert.ok(nclose(a.y, second >= 5 ? 0.5 : 2, 1e-12));
  }
  assert.equal(reads.length, count);
});

test("a transferred prop keeps its solved offset until launch", () => {
  const retained: IRetainedProps = {
    declarations: [{ ...props.declarations[0]!, held: { subject: "a", side: "right", site: "R" } },
      { id: "rack", points: {}, frame: origin, held: { subject: "a", side: "left", site: "handle" } }],
    sites: new Map([...props.sites, ["rack", new Map([["handle", origin], ["slot", frame(0, 0, 1)]])]]),
    carrier: (id, site, { filmSecond }) => id !== "a" ? undefined :
      site === "gripRight" ? frame(0, 1, 0) : frame(0, 1, filmSecond),
  };
  const transfer: IHumanAction.Part = { type: "custodyTransfer", props: {
    prop: "box", to: { type: "mount", entity: "rack", site: "slot" }, time: "seat",
  } };
  const loose: IHumanAction.Part = { type: "custodyLoose", props: {
    prop: "box", time: "go", speed: 4, line: { type: "own", from: "L", to: "R" },
  } };
  const seat = action("seat", 0, 4, [transfer], { seat: 3 });
  const fire = action("fire", 4, 8, [loose], { go: 6 });
  const result = prepare([seat, fire], retained);
  assert.ok(result.success);
  assert.equal(result.value.custody[0]!.interval.end, 3);
  const settled = [...result.value.custody];
  const reader = preparePerformanceReader({
    actions: [seat.row, fire.row], events: [], cues: [], interactions: [], simulations: [],
    custody: settled, contacts: result.value.contacts,
  }, { start: 0, end: 8 }, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: [actor(filmSecond)], shapes: [], flights: [], effects: [], inHand: [], groupContacts: [],
  } }), undefined, retained);
  assert.ok(result.value.attach?.(reader, settled).success);
  const mount = settled.find((entry) => entry.carrier === "rack");
  assert.deepEqual(mount?.interval, { start: 3, end: 6 });
  for (const second of [5, 3, 4]) {
    const pose = reader.prop("box", { filmSecond: second });
    assert.ok(pose.success && vclose(pose.value.position, { x: 0.25, y: 1, z: second - 3 }, 0));
  }
  assert.ok(!prepare([seat, seat], retained).success);
  assert.ok(!prepare([action("invalid", 0, 4, [{ ...transfer, props: {
    ...transfer.props, to: { type: "mount", entity: "box", site: "L" },
  } }], { seat: 3 })], retained).success);
});

test("a mouth release ends only the carried projectile and preserves the launcher grip", () => {
  const retained: IRetainedProps = {
    ...props, declarations: [{ ...props.declarations[0]!, held: { subject: "a", side: "right", site: "R" } },
      { id: "round", points: {}, frame: origin }],
    sites: new Map([["box", new Map([
      ["R", frame(-0.25, 0, 0)], ["L", { ...frame(0.25, 0, 0), rotation: { x: 1, y: 0, z: 0, w: 0 } }],
    ])]]),
    carrier: (id, site, { filmSecond }) => id === "a" && site === "gripRight"
      ? frame(0, 1, filmSecond) : undefined,
  };
  const loose: IHumanAction.Part = { type: "custodyLoose", props: {
    prop: "round", time: "go", speed: 4, line: { type: "mouth", prop: "box", site: "L" },
  } };
  const send = (parts: IHumanAction.Part[]) => prepare([action("serve", 2, 4, parts, { go: 3 })], retained);
  const result = send([loose]);
  assert.ok(result.success);
  assert.deepEqual(result.value.custody.map(({ prop, carrier, interval }) => [prop, carrier, interval.end]),
    [["box", "a", 8], ["round", "box", 3]]);
  assert.ok(!send([loose, loose]).success);
  const human = action("serve", 2, 4, [loose], { go: 3 });
  const interval = { start: 0, end: 8 };
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "launch" }, environment: undefined,
    performers: [], props: retained.declarations, groupContacts: [], forces: [], simulations: [],
    timing: { interval, humans: [human], performers: ["a"], actions: [human.row],
      calls: [{ index: 0, ordinal: 0, action: "serve" }], events: [], cues: [], interactions: [], tracks: [] },
  };
  const reader = preparePerformanceReader({
    actions: [human.row], events: [], cues: [], interactions: [], simulations: [],
    custody: result.value.custody, contacts: result.value.contacts,
  }, interval, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: [actor(filmSecond)], shapes: [], flights: [], inHand: [], effects: [], groupContacts: [],
  } }), undefined, retained);
  const flight = prepareFlights(snapshot, reader);
  assert.ok(flight.success);
  assert.equal(flight.value.interactions.length, 1);
  const event = flight.value.interactions[0]!;
  assert.ok(vclose(event.point!, { x: 0.5, y: 1, z: 3 }, 0));
  assert.ok(vclose(event.velocity!, { x: 0, y: -4, z: 1 }, 0));
  const before = reader.prop("round", { filmSecond: 3, side: "left" });
  assert.ok(before.success);
  const after = flight.value.read({ filmSecond: 3, side: "right" })[0]!;
  assert.ok(vclose(after.state.position, before.value.position, 0));
  assert.deepEqual(after.state.rotation, before.value.rotation);
});

test("a joint release closes the incoming grip exactly once and leaves no resting pose", () => {
  const launch: IHumanAction.Part = { type: "custodyLaunch", props: {
    prop: "box", time: "throw", sides: ["left", "right"],
    aim: { type: "velocity", velocity: { x: 0, y: 1, z: 2 } },
  } };
  const send = (parts: IHumanAction.Part[]) =>
    prepare([pickup, secondHand, action("pass", 3, 5, parts, { throw: 4 })]);
  const result = send([launch]);
  assert.ok(result.success);
  assert.equal(result.value.custody.length, 1);
  assert.equal(result.value.custody[0]!.interval.end, 4);
  assert.ok(nclose(hand(result.value, "right", 4, true).position.z, 2, 1e-12));
  assert.equal(result.value.arms.some((arm) => arm.end > 4), false);
  assert.equal(result.value.placed("box", { filmSecond: 5 }), null);
  assert.equal(send([launch, launch]).success, false);
  const early = send([...carry.parts, launch]);
  assert.ok(!early.success);
  assert.equal(early.errors[0]!.kind, "conflict");
  assert.equal(send([{ ...launch, props: { ...launch.props, sides: ["right"] } }]).success, false);
});

test("a prop leaves the point of an implement that stays in the hand", () => {
  const staged: IRetainedProps = {
    ...props, declarations: [{ ...props.declarations[0]!, held: { subject: "a", side: "right", site: "R" } },
      { id: "dart", points: {}, frame: origin }],
  };
  const launch = (from: { prop: string; point: string }, side: Side = "right"): IHumanAction.Part => ({
    type: "custodyLaunch", props: { prop: "dart", from, time: "throw", sides: [side],
      aim: { type: "velocity", velocity: { x: 0, y: 1, z: 2 } } },
  });
  const send = (parts: IHumanAction.Part[], retained: IRetainedProps = staged) =>
    prepare([action("cast", 2, 5, parts, { throw: 4 })], retained);
  const from = { prop: "box", point: "L" };
  const rows = (retained: IRetainedProps) => {
    const result = send([launch(from)], retained);
    assert.ok(result.success);
    return result.value.custody.map(({ prop, carrier, site, interval }) => [prop, carrier, site, interval.start, interval.end]);
  };
  const expected = [["box", "a", "gripRight", 0, 8], ["dart", "box", "L", 0, 4]];
  assert.deepEqual(rows(staged), expected);
  const mounted = (point: string): IRetainedProps => ({ ...staged, declarations: [staged.declarations[0]!,
    { ...staged.declarations[1]!, mounted: { prop: "box", point, offset: origin } }] });
  assert.deepEqual(rows(mounted("L")), expected);
  // Another seat, another hand, an unmeasured point, a second release and an implement that no hand holds.
  assert.equal(send([launch(from)], mounted("foot")).success, false);
  assert.equal(send([launch(from, "left")]).success, false);
  assert.equal(send([launch({ prop: "box", point: "absent" })]).success, false);
  assert.equal(send([launch(from), launch(from)]).success, false);
  assert.equal(send([launch(from)], { ...staged, declarations: [props.declarations[0]!, staged.declarations[1]!] }).success, false);
});

test("successive rebounds leave both flight intervals free of grip and arm ownership", () => {
  const retained: IRetainedProps = {
    ...props, declarations: [{ ...props.declarations[0]!, held: { subject: "a", side: "right", site: "R" } }],
  };
  const launch = (time: string, caught: string, start?: string): IHumanAction.Part => ({
    type: "custodyLaunch", props: { prop: "box", time, start, sides: ["right"], aim: { type: "rebound", time: caught } },
  });
  const send = (parts: IHumanAction.Part[]) => prepare([action("bounce", 0, 6, parts,
    { first: 1, catch: 2, second: 3, last: 4 })], retained);
  const first = launch("first", "catch");
  const plan = send([first, launch("second", "last", "catch")]);
  assert.ok(plan.success);
  assert.deepEqual(plan.value.custody.map(({ interval }) => interval),
    [{ start: 0, end: 1 }, { start: 2, end: 3 }, { start: 4, end: 8 }]);
  assert.deepEqual(plan.value.contacts.map(({ start, end }) => [start, end]), [[0, 1], [2, 3], [4, 6]]);
  assert.equal(plan.value.arms.length, 0);
  assert.equal(send([first, launch("second", "last", "first")]).success, false);
  assert.equal(send([launch("first", "first")]).success, false);
  assert.equal(send([launch("first", "missing")]).success, false);
});

test("an initial grip follows a root-relative move with a key named in world space", () => {
  const retained: IRetainedProps = {
    ...props, declarations: [{ ...props.declarations[0]!, held: { subject: "a", side: "right", site: "R" } }],
  };
  const result = prepare([action("raise", 3, 4, [{
    type: "custodyMove", props: {
      prop: "box", lead: "right", frame: { type: "root" },
      path: [{ time: "start", pose: { position: frame(0, 1, 0).position, rotation: { x: 0, y: 0, z: 0, w: -1 } } },
        { time: "end", pose: { type: "world", transform: frame(0, 2, 1) } }],
    },
  }])], retained);
  assert.ok(result.success);
  assert.equal(result.value.custody.length, 1);
  assert.deepEqual(result.value.custody[0]!.interval, { start: 0, end: 8 });
  assert.ok(vclose(hand(result.value, "right", 3.5).position, { x: -0.25, y: 1.5, z: 0.5 }, 1e-12));
  assert.ok(vclose(hand(result.value, "right", 4).position, { x: -0.25, y: 2, z: 1 }, 1e-12));
});

test("a second pickup ends the rest at the new closure and uses the deposited frame", () => {
  const result = prepare([pickup, secondHand, carry, place, action("takeAgain", 7, 8, [{
    type: "gripOn", props: {
      target: { type: "site", entity: "box", site: "R" }, side: "right", time: "close",
    },
  }], { close: 7.5 })]);
  assert.ok(result.success);
  const plan = result.value;
  assert.deepEqual(plan.custody.map((row) => row.interval), [{ start: 1, end: 6 }, { start: 7.5, end: 8 }]);
  assert.ok(plan.placed("box", { filmSecond: 7.5, side: "left" }));
  assert.equal(plan.placed("box", { filmSecond: 7.5 }), null);
  assert.ok(vclose(hand(plan, "right", 7.5).position, { x: -0.25, y: 0.5, z: 2 }, 1e-12));
});

test("carrying opens the shoulder only to the measured trunk gap and rejects a blocked arm", () => {
  const posed = (angle: number) => K.indexResolvedBones((["hips", "rightLowerArm", "rightHand"] as const)
    .map((bone) => ({ bone, worldPosition: frame(bone === "hips" ? 0 : angle / 100, 0, 0).position,
      worldRotation: origin.rotation, localRotation: origin.rotation })));
  const entered = { ...actor(0), bones: posed(0) };
  const body = (radius: number): IRig => ({
    ...rigs.get("a")!,
    skeleton: { id: "carrier", bones: (["rightUpperArm", "rightLowerArm", "rightHand"] as const)
      .map((bone) => ({ bone, parent: null, constraint: null,
        rest: { translation: origin.position, rotation: origin.rotation, scale: { x: 1, y: 1, z: 1 } } })) },
    geometry: { joints: [], collisionExclusions: [], segments: ["hips", "rightLowerArm"].map((bone) => ({
      bone, shapes: [{ kind: "sphere", id: bone, material: "skin", radius, transform: origin }],
    })) },
    resolve: (pose) => posed(pose.joints.find(({ bone }) => bone === "rightUpperArm")!.abduction!),
  });
  const carry = prepareCarrySocket(body(0.1), entered, "right", origin, 90);
  assert.ok(carry.success);
  const clearance = carry.value.position.x - 0.2;
  assert.ok(clearance >= Film.FILM_SELF && clearance <= Film.FILM_SELF + Rom.ROM_TOLERANCE / 100);
  assert.ok(!prepareCarrySocket(body(5), entered, "right", origin, 90).success);
  assert.ok(!prepareCarrySocket(body(0.1), entered, "right", origin, 360).success);
});

test("a shared world path binds each station once regardless of performer order", () => {
  const bodies = new Map(rigs);
  bodies.set("b", rigs.get("a")!);
  function carry(performer: string, arrival: Frame): IHumanAction {
    const result = action("carry", 0, 8, [{ type: "custodyShare", props: {
      prop: "box", frame: { type: "world", transform: origin },
      holders: [
        { subject: "a", side: "left", site: "L", start: "start" },
        { subject: "b", side: "right", site: "R", start: "start" },
      ],
      path: [{ time: "start", pose: frame(0, 1, 1) }, { time: "end", pose: arrival }],
    } }]);
    return { ...result, row: { ...result.row, performer } };
  }
  const first = carry("a", frame(0, 2, 1));
  const second = carry("b", frame(0, 2, 1));
  const result = prepare([second, first], props, bodies);
  assert.ok(result.success);
  assert.deepEqual(result.value.custody.map((hold) => hold.carrier), ["a"]);
  assert.equal(result.value.contacts.length, 2);
  assert.ok(vclose(hand(result.value, "left", 4).position, { x: 0.25, y: 1.5, z: 1 }));
  assert.ok(vclose(hand(result.value, "right", 4).position, { x: -0.25, y: 1.5, z: 1 }));
  for (const participants of [[first], [first, carry("b", frame(1, 2, 1))]]) {
    const bad = prepare(participants, props, bodies);
    assert.ok(!bad.success && bad.errors.some((finding) => finding.kind === "conflict"));
  }
});

test("carriers state one path to the last digit in the world, and to rounding through their own frames", () => {
  const bodies = new Map([...rigs, ["b", rigs.get("a")!]]);
  const share = (frame: Shared["frame"], start: Frame, end: Frame): IHumanAction.Part => ({ type: "custodyShare", props: {
    prop: "box", frame,
    holders: [
      { subject: "a", side: "left", site: "L", start: "start" }, { subject: "b", side: "right", site: "R", start: "start" },
    ],
    path: [{ time: "start", pose: start }, { time: "end", pose: end }],
  } });
  const carried = (first: IHumanAction.Part, second: IHumanAction.Part) => prepare((["a", "b"] as const).map((performer, i) => {
    const result = action("carry", 0, 8, [i ? second : first]);
    return { ...result, row: { ...result.row, performer } };
  }), props, bodies);
  const world: Shared["frame"] = { type: "world", transform: origin }, root: Shared["frame"] = { type: "root" };
  const stated = share(world, frame(0, 1, 1), frame(0, 2, 1));
  assert.ok(carried(stated, stated).success);
  // The root has gone one metre along z by the end.
  const own = share(root, frame(0, 1, 1), frame(0, 2, 0));
  assert.ok(carried(own, own).success);
  assert.ok(carried(stated, own).success);
  assert.ok(carried(stated, share(root, frame(0, 1, 1), frame(0, 2 + 1e-12, 0))).success);
  for (const [first, second] of [
    [stated, share(world, frame(0, 1, 1), frame(0, 2 + 1e-12, 1))],
    [stated, share(world, frame(0, 1, 1), frame(0, 2.001, 1))],
    [stated, share(world, frame(0, 1, 1), { ...frame(0, 2, 1), rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(1) })],
    [own, share(root, frame(0, 1, 1), frame(0, 2 + 1e-6, 0))],
    // Both agree with each other, but the load does not rest there.
    [share(world, frame(0, 1.001, 1), frame(0, 2, 1)), share(world, frame(0, 1.001, 1), frame(0, 2, 1))],
  ] as const) {
    const bad = carried(first, second);
    assert.ok(!bad.success);
    assert.deepEqual([bad.errors[0]!.kind, bad.errors[0]!.expected], ["conflict", "one continuous world trajectory"]);
  }
});

test("a shared pickup drives both grips through a lift and a slide without creating another owner", () => {
  const result = prepare([action("lift", 0, 2, [{
    type: "custodyShare", props: {
      prop: "box", approach: "together", frame: { type: "world", transform: origin },
      holders: [{ side: "left", site: "L", start: "close" }, { side: "right", site: "R", start: "close" }],
      path: [{ time: "close", pose: frame(0, 1, 1) }, { time: "end", pose: frame(0, 2, 1) }],
    },
  }], { close: 1 }), action("slide", 2, 3, [{
    type: "moveHeld", held: { prop: "box", performer: "a", axis: "prop" },
    props: {
      frame: { type: "world", transform: origin }, support: { site: "L", freedom: { type: "fixed" } },
      path: [{ time: "start", pose: { type: "root", entity: "box" } },
        { time: "end", pose: { type: "proportional", of: { type: "root", entity: "box" },
          x: { from: { type: "world", transform: frame(1, 0, 0) } } } }],
    },
  }])]);
  assert.ok(result.success);
  assert.equal(result.value.custody.length, 1);
  assert.ok(nclose(hand(result.value, "right", 1.5).position.y, 1.5, 1e-12));
  assert.ok(vclose(hand(result.value, "left", 2.5).position, { x: 0.75, y: 2, z: 1 }, 1e-12));
});

test("a closure on the terminal boundary contributes only its incoming hand path", () => {
  const result = prepare([action("take", 7, 8, secondHand.parts.slice())]);
  assert.ok(result.success);
  assert.equal(result.value.custody.length, 0);
  assert.equal(result.value.contacts.length, 0);
  assert.ok(vclose(hand(result.value, "left", 8, true).position, { x: 0.25, y: 1, z: 1 }, 1e-12));
});

test("an unmeasured grip, absent handle and conflicting take remain distinct refusals", () => {
  const missing = prepare([pickup], props, new Map());
  assert.ok(!missing.success);
  assert.equal(missing.errors[0]!.value, "gripRight");
  const reads: number[] = [];
  const invalid = prepare([action("take", 0, 1, [
    { type: "gripOn", props: {
      side: "left", time: "end", target: { type: "site", entity: "box", site: "absent" },
    } },
    { type: "gripOn", props: {
      side: "right", time: "end", target: { type: "site", entity: "box", site: "R" },
      take: true, release: "end",
    } },
  ])], props, rigs, reads);
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map(({ kind }) => kind), ["affordance", "parameter"]);
  assert.equal(reads.length, 0);
});

test("incoming hand predicates distinguish a held handle, an occupied bearing and an empty hand", () => {
  const display = action("display", 2, 3, [{ type: "entered", props: {
    require: { held: [{ prop: "box", side: "right" }], free: ["left"] },
  } }]);
  assert.ok(prepare([pickup, display]).success);
  assert.equal(prepare([display]).success, false);
  const support: Reader.IContact = {
    start: 1, end: 2, performer: "a", action: "take", counterpart: null,
    part: "leftHand", kind: "bear", support: { kind: "ground", point: origin.position },
  };
  assert.equal(prepare([pickup, display], props, rigs, [], [support]).success, false);
  assert.ok(prepare([pickup, display], props, rigs, [], [{ ...support, end: 1.5 }]).success);
  const wrong = action("wrong", 2, 3, [{ type: "entered", props: {
    require: { held: [{ prop: "box", side: "left" }] },
  } }]);
  assert.equal(prepare([pickup, wrong]).success, false);
  assert.equal(prepare([pickup, secondHand, carry, place,
    action("late", 7, 8, [...display.parts])]).success, false);
});

test("a single entered holder drives only its measured handle", () => {
  const retained = { ...props, declarations: [{ ...props.declarations[0]!,
    held: { subject: "a", side: "right" as const, site: "R" } }] };
  const move = (site: string) => action("vacuum", 0, 2, [{ type: "custodyShare", props: {
    prop: "box", holders: [{ side: "right", site }], frame: { type: "root" },
    path: [{ time: "start", pose: frame(0, 1, 0) }, { time: "end", pose: frame(0, 1, 1) }],
  } }]);
  const result = prepare([move("R")], retained);
  assert.ok(result.success);
  assert.ok(vclose(hand(result.value, "right", 2).position, frame(-0.25, 1, 1).position, 1e-12));
  assert.equal(prepare([move("L")], retained).success, false);
});

test("a placement approaches and retreats over stated distances of 0 or more", () => {
  const request = place.parts[0]!;
  assert.ok(request.type === "custodyPlace");
  const stated = request.props;
  function placeWith(setback: number, retreat: number): boolean {
    return prepare([pickup, secondHand, carry, {
      row: place.row,
      parts: [{ type: "custodyPlace", props: { ...stated, setback, retreat } }],
    }]).success;
  }
  assert.equal(placeWith(0, 0.25), true);
  assert.equal(placeWith(-0.01, 0.25), false);
  assert.equal(placeWith(0, -0.01), false);
});

test("an entered bearing needs the named prior surface even without a hand predicate", () => {
  const task = action("assist", 2, 4, [{ type: "entered", props: {
    require: { base: "lying", bearing: [{ part: "back", kind: "lie" }] },
  } }]);
  const back: Reader.IContact = {
    performer: "a", action: "rest", start: 0, end: 2, kind: "lie", part: "back",
    counterpart: null, support: { kind: "ground", point: origin.position },
  };
  assert.ok(prepare([task], props, rigs, [], [back]).success);
  assert.equal(prepare([task], props, rigs, [], [{ ...back, load: 0 }]).success, false);
  const grip: Reader.IContact = { ...back, part: "leftHand", kind: "grip",
    support: { kind: "prop", subject: "bar", carries: false } };
  const hang = action("hang", 2, 4, [{ type: "entered", props: {
    require: { bearing: [{ part: "leftHand", kind: "grip" }] },
  } }]);
  assert.equal(prepare([hang], props, rigs, [], [grip]).success, false);
  assert.ok(prepare([hang], props, rigs, [], [{ ...grip, load: 0.75 }]).success);
  assert.equal(prepare([hang], props, rigs, [], [{ ...grip, load: 1,
    support: { kind: "prop", subject: "box" } }]).success, false);
  assert.equal(prepare([task], props, rigs, [], [{ ...back, part: "chest" }]).success, false);
  assert.equal(prepare([task], props, rigs, [], [{ ...back, end: 1 }]).success, false);
});

test("a temporary grip has to rest for the entire next stationary action", () => {
  const touch = action("grasp", 0, 2, [{ type: "gripOn", props: {
    target: { type: "site", entity: "box", site: "R" }, side: "right", time: "close", take: false,
  } }], { close: 1 });
  const rest = action("wait", 2, 4, [{ type: "entered", props: { require: { stationary: true } } }]);
  assert.equal(prepare([touch, rest], props, rigs, [], [], () => undefined).success, false);
  assert.ok(prepare([touch, rest], props, rigs, [], [], (id, site, until) =>
    id === "box" && site === "R" && until === 4 ? origin : undefined).success);
});

test("an entered grip alone cannot establish a hoist attachment or a blade meeting", () => {
  const retained = { ...props, declarations: [{ ...props.declarations[0]!,
    held: { subject: "a", side: "right" as const, site: "R" } }, { id: "flag", points: {}, frame: origin }] };
  const held = { side: "right" as const, prop: "box" };
  for (const staff of ["box", "wrong"])
    assert.equal(prepare([action("wave", 0, 1, [{ type: "entered", props: {
      require: { hoist: { textile: "flag", staff } },
    } }])], retained).success, false);
  assert.equal(prepare([action("turn", 0, 1, [{ type: "entered", props: {
    require: { held: [{ ...held, takenBy: { performer: "b", action: "parry" } }] },
  } }])], retained).success, false);
});

test("hoist admission requires two declared subjects and the specified textile edge", () => {
  const subject = { type: "reference", target: "model", id: "banner" } as const;
  const panel = { id: "flag", subject, points: {}, frame: origin, soft: {
    type: "textile", columns: 2, rows: 2, friction: 0, staff: "pole",
    solver: { fixedStepDuration: 0.25, gravity: origin.position, drag: 0, iterations: 4,
      referenceSpeed: 1, maxSteps: 32, stiffness: { structural: 1, shear: 1, bend: 1 } },
  } } as const;
  const pole = { id: "pole", subject, points: {}, frame: origin };
  const wave = action("wave", 0, 1, [{ type: "entered", props: {
    require: { hoist: { textile: panel.id, staff: pole.id } },
  } }]);
  function admit(declarations: IRetainedProps["declarations"]) {
    return prepare([wave], { declarations, sites: new Map() }).success;
  }
  assert.ok(admit([pole, panel]));
  assert.equal(admit([panel]), false);
  assert.equal(admit([pole, { ...panel, soft: { ...panel.soft, staff: "other" } }]), false);
  assert.equal(admit([{ ...pole, subject: undefined }, panel]), false);
});

test("a resting slab keeps the entered heading at the destination socket without solving again", () => {
  const mark = { type: "world", transform: { position: frame(0, 0, 2).position,
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } } } as const;
  function deposit(normal: Frame["position"], reads: number[]) {
    return prepare([pickup, action("put", 2, 5, [{ type: "custodyPlace", props: {
      prop: "box", side: "right", via: "L", target: { type: "rest", on: mark },
      freedom: { type: "slab", of: mark, normal },
      start: "start", time: "settle", end: "end", setback: 0, retreat: 0.25,
    } }], { settle: 4 })], props, rigs, reads);
  }
  const reads: number[] = [];
  const result = deposit({ x: 0, y: 1, z: 0 }, reads);
  assert.ok(result.success);
  const count = reads.length;
  for (const second of [7, 4, 5, 6, 4.5]) {
    const pose = result.value.placed("box", { filmSecond: second })!;
    assert.ok(vclose(pose.position, { x: -0.25, y: 0, z: 2 }, 1e-12));
    assert.ok(nclose(pose.rotation.w, 1, 1e-12));
  }
  assert.equal(reads.length, count);
  assert.ok(!deposit({ x: 0, y: 0, z: 0 }, []).success);
});

test("custodyRegrip twists a held prop cleanly about its axis and refuses unsupported regrip moves", () => {
  const twist = action("regrip", 2, 4, [{ type: "custodyRegrip", props: {
    prop: "box", side: "right", move: { type: "twist", axis: "R", angle: 90 },
    start: "start", end: "end",
  } }]);
  const result = prepare([pickup, twist]);
  assert.ok(result.success);
  const startHand = hand(result.value, "right", 2);
  const endHand = hand(result.value, "right", 4, true);
  // Rotating about R's +X keeps R's world position stationary while turning 90 degrees.
  assert.ok(vclose(startHand.position, endHand.position, 1e-12));
  assert.ok(nclose(Q.angle(startHand.rotation, endHand.rotation), Math.PI / 2, 1e-9));
  // Wrong side, missing axis and non-twist regrip moves are refused.
  assert.equal(prepare([pickup, action("badSide", 2, 4, [{ type: "custodyRegrip", props: {
    prop: "box", side: "left", move: { type: "twist", axis: "R", angle: 90 }, start: "start", end: "end",
  } }])]).success, false);
  assert.equal(prepare([pickup, action("badAxis", 2, 4, [{ type: "custodyRegrip", props: {
    prop: "box", side: "right", move: { type: "twist", axis: "absent", angle: 90 }, start: "start", end: "end",
  } }])]).success, false);
  assert.equal(prepare([pickup, action("badMove", 2, 4, [{ type: "custodyRegrip", props: {
    prop: "box", side: "right", move: { type: "shift", site: { type: "site", entity: "box", site: "L" } }, start: "start", end: "end",
  } }])]).success, false);
});

test("custodyTransfer admits unheld-to-held-mount scoop transfer once and refuses duplicate transfer", () => {
  const morsel = { id: "morsel", points: {}, frame: frame(0, 1, 1) };
  const scoopProps: IRetainedProps = {
    declarations: [...props.declarations, morsel],
    sites: new Map<string, ReadonlyMap<string, Frame>>([...props.sites, ["morsel", new Map()]]),
  };
  const scoop = action("scoop", 2, 4, [{ type: "custodyTransfer", props: {
    prop: "morsel", to: { type: "mount", entity: "box", site: "L" }, time: "end",
  } }]);
  assert.ok(prepare([pickup, scoop], scoopProps).success);
  // Duplicate transfer on an already-transferred prop is refused.
  assert.equal(prepare([pickup, scoop, action("again", 4, 6, [{ type: "custodyTransfer", props: {
    prop: "morsel", to: { type: "mount", entity: "box", site: "L" }, time: "end",
  } }])], scoopProps).success, false);
  // Scoop fails when the receiving prop is not held by the performer.
  assert.equal(prepare([scoop], scoopProps).success, false);
});

test("a carrier follows the walking hands and stays put at release", () => {
  const push = (site: string, force: number) => action("haul", 3, 4, [{ type: "custodyPush", props: {
    carrier: "box", direction: "push", resistance: { type: "force", newtons: force },
    handles: [{ side: "left", site: "L" }, { side: "right", site }],
    start: "start", end: "end", release: "end",
    path: [{ time: "start", pose: { type: "root", entity: "box" } }, { time: "end", pose: frame(0, 1, 2) }],
  } }]);
  const approach = action("approach", 2, 3, [{ type: "gripOn", props: {
    target: { type: "site", entity: "box", site: "R" }, side: "right", time: "end", take: false,
  } }]);
  const result = prepare([approach, push("R", 10)]);
  assert.ok(result.success);
  const plan = result.value;
  assert.equal(plan.contacts.length, 2);
  for (const t of [3.75, 3, 3.25, 4]) {
    const pose = plan.placed("box", { filmSecond: t })!;
    assert.deepEqual(pose.position, frame(0, 1, t - 2).position);
    for (const side of ["left", "right"] as const)
      assert.deepEqual(hand(plan, side, t, t === 4).position, frame(side === "left" ? 0.25 : -0.25, 1, t - 2).position);
  }
  assert.deepEqual(plan.placed("box", { filmSecond: 6 }), frame(0, 1, 2));
  assert.equal(prepare([push("missing", 10)]).success, false);
  assert.equal(prepare([push("R", -1)]).success, false);
  assert.equal(prepare([push("R", 10), push("R", 10)]).success, false);
});

test("IHolder.along allows two carriers on one bar site when separated by hand breadth and refuses overlap or out-of-span", () => {
  const barRig = { ...rigs.get("a")!, human: true, measures: new Map([["handBreadth" as const, 0.09]]) };
  const bodies = new Map([["a", barRig], ["b", barRig]]);
  const barProps: IRetainedProps = {
    declarations: [{ id: "bar", frame: frame(0, 1, 1), points: {} }],
    sites: new Map([["bar", new Map([["rail", frame(0, 0, 0)]])]]),
    participants: new Map([["bar", {
      subject: "bar", frame: frame(0, 1, 1), points: {},
      affordances: [{ id: "rail", kind: "handle", symmetry: "none", grip: "power", length: 1.0, extent: null,
        frame: { translation: { x: 0, y: 0, z: 0 }, rotation: origin.rotation, scale: { x: 1, y: 1, z: 1 } } }],
    }]]),
  };
  function shareCarry(performer: string, aAlong: number, bAlong: number): IHumanAction {
    const result = action("carryBar", 0, 8, [{ type: "custodyShare", props: {
      prop: "bar", frame: { type: "world", transform: origin },
      holders: [
        { subject: "a", side: "left", site: "rail", along: aAlong, start: "start" },
        { subject: "b", side: "right", site: "rail", along: bAlong, start: "start" },
      ],
      path: [{ time: "start", pose: frame(0, 1, 1) }, { time: "end", pose: frame(0, 2, 1) }],
    } }]);
    return { ...result, row: { ...result.row, performer } };
  }
  const ok = prepare([shareCarry("a", -0.3, 0.3), shareCarry("b", -0.3, 0.3)], barProps, bodies);
  assert.ok(ok.success, ok.success ? "" : JSON.stringify(ok.errors));
  assert.ok(vclose(hand(ok.value, "left", 4).position, { x: -0.3, y: 1.5, z: 1 }, 1e-12));
  assert.ok(vclose(hand(ok.value, "right", 4).position, { x: 0.3, y: 1.5, z: 1 }, 1e-12));

  // Overlapping hands (0.04 m < 0.09 m handBreadth) refuse with conflict.
  const overlap = prepare([shareCarry("a", -0.02, 0.02), shareCarry("b", -0.02, 0.02)], barProps, bodies);
  assert.equal(overlap.success, false);
  assert.equal(overlap.errors[0]?.kind, "conflict");

  // Offset outside declared bar length (0.6 > 0.5 m half-length) refuses with range.
  const outOfSpan = prepare([shareCarry("a", -0.6, 0.3), shareCarry("b", -0.6, 0.3)], barProps, bodies);
  assert.equal(outOfSpan.success, false);
  assert.equal(outOfSpan.errors[0]?.kind, "range");

  // Both go on from a bar that they have turned and moved. A hand keeps its place along it and never slides.
  const turned: Frame = { position: { x: 0.37, y: 1.3, z: 1.71 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(37) };
  const beyond: Frame = { ...turned, position: { x: 0.37, y: 1.1, z: 2.3 } };
  function goOn(aAlong: number): ReturnType<typeof prepare> {
    function stage(name: string, performer: string, start: number, along: number, from: Frame, to: Frame): IHumanAction {
      const result = action(name, start, start + 4, [{ type: "custodyShare", props: {
        prop: "bar", frame: { type: "world", transform: origin },
        holders: [
          { subject: "a", side: "left", site: "rail", along, start: "start" },
          { subject: "b", side: "right", site: "rail", along: 0.3, start: "start" },
        ],
        path: [{ time: "start", pose: from }, { time: "end", pose: to }],
      } }]);
      return { ...result, row: { ...result.row, performer } };
    }
    return prepare([
      ...["a", "b"].map((performer) => stage("turnBar", performer, 0, -0.3, frame(0, 1, 1), turned)),
      ...["a", "b"].map((performer) => stage("lowerBar", performer, 4, aAlong, turned, beyond)),
    ], barProps, bodies);
  }
  const kept = goOn(-0.3);
  assert.ok(kept.success, kept.success ? "" : JSON.stringify(kept.errors));
  for (const [side, along] of [["left", -0.3], ["right", 0.3]] as const)
    assert.ok(vclose(hand(kept.value, side, 8, true).position, V.add(beyond.position,
      Q.rotateVector(beyond.rotation, { x: along, y: 0, z: 0 })), 1e-12), side);
  for (const slid of [-0.301, -0.3 + 2e-9]) {
    const refused = goOn(slid);
    assert.ok(!refused.success);
    assert.match(refused.errors[0]!.reason, /does not slide/);
  }
});

test("custodyGive and custodyReceive transfer, withdraw, decline and refuse unmatched roles", () => {
  const bodies = new Map([["a", rigs.get("a")!], ["b", rigs.get("a")!]]);
  const share = {
    kind: "handover" as const, prop: "box",
    roles: [
      { name: "giver", subject: "a", side: "right" as const },
      { name: "receiver", subject: "b", side: "right" as const },
    ],
    at: { type: "world" as const, transform: frame(0, 1, 0.5) },
  };
  const meeting = {
    frames: {
      giver: { type: "meeting" as const, meeting: share, role: "giver" },
      receiver: { type: "meeting" as const, meeting: share, role: "receiver" },
    },
    width: 0.07, dwell: 0.3,
  };
  function handoverPair(outcome: "transfer" | "withdraw" | "decline"): IHumanAction[] {
    const give = action("handOver", 2, 4, [{ type: "custodyGive", props: {
      prop: "box", side: "right", meeting, outcome, time: "contact", release: "release",
    } }], { contact: 2.5, release: outcome === "withdraw" ? 2.5 : 3.0 });
    const receive = action("receive", 2, 4, [{ type: "custodyReceive", props: {
      prop: "box", site: "L", side: "right", meeting, outcome, time: "contact", release: "release",
    } }], { contact: 2.5, release: outcome === "withdraw" ? 2.5 : 3.0 });
    return [pickup, give, { ...receive, row: { ...receive.row, performer: "b" } }];
  }

  const transferred = prepare(handoverPair("transfer"), props, bodies);
  assert.ok(transferred.success, transferred.success ? "" : JSON.stringify(transferred.errors));
  assert.deepEqual(transferred.value.custody.map(({ carrier, interval }) => [carrier, interval.start, interval.end]), [
    ["a", 1, 3.0],
    ["b", 2.5, 8],
  ]);

  const withdrawn = prepare(handoverPair("withdraw"), props, bodies);
  assert.ok(withdrawn.success, withdrawn.success ? "" : JSON.stringify(withdrawn.errors));
  assert.deepEqual(withdrawn.value.custody.map(({ carrier, interval }) => [carrier, interval.start, interval.end]), [
    ["a", 1, 8],
  ]);
  // The fingertips lie 0.18 m beyond the grip, so they come to the handle at (0.25, 1, 0.5) and the grip does not.
  const short = withdrawn.value.arms.find(({ performer }) => performer === "b")!.at({ filmSecond: 2.5 }, actor(2.5))!.position;
  const handle = { x: 0.25, y: 1, z: 0.5 }, shoulder = { x: -0.2, y: 1.4, z: 0 };
  assert.ok(nclose(V.distance(short, handle), 0.18, 1e-12));
  assert.ok(nclose(V.distance(short, shoulder), V.distance(handle, shoulder) - 0.18, 1e-12));

  const declined = prepare(handoverPair("decline"), props, bodies);
  assert.ok(declined.success, declined.success ? "" : JSON.stringify(declined.errors));
  assert.deepEqual(declined.value.custody.map(({ carrier, interval }) => [carrier, interval.start, interval.end]), [
    ["a", 1, 8],
  ]);

  const unmatched = prepare([handoverPair("transfer")[2]!], props, bodies);
  assert.equal(unmatched.success, false);
  assert.equal(unmatched.errors[0]?.kind, "conflict");
});

test("material particle grips drive both hands without rigid custody and validate soft anchors", () => {
  const textileProps = (anchored: boolean): IRetainedProps => ({
    declarations: [{
      id: "cloth", frame: frame(0, 1, 0.3), points: {},
      soft: {
        type: "textile", columns: 3, rows: 5, friction: 0.4,
        ...(anchored ? { anchors: [{ id: "eye", particle: 2, position: null }] } : {}),
        solver: {
          fixedStepDuration: 1 / 480, referenceSpeed: 0.6, maxSteps: 4000,
          gravity: { x: 0, y: -9.80665, z: 0 }, drag: 0.3, iterations: 4,
          stiffness: { structural: 1, shear: 0.8, bend: 0.2 },
        },
      },
    }],
    sites: new Map(),
  });
  function gripPart(side: "left" | "right", particle: number, anchored?: boolean): IHumanAction.Part {
    return {
      type: "gripOn",
      props: {
        side, time: "grasped", release: "released", back: "end",
        target: { type: "material", entity: "cloth", particle, ...(anchored ? { anchored } : {}) },
        stages: [
          { type: "goal", start: "grasped", goal: { effector: { type: "hand", side, surface: "grip" }, target: { type: "world", transform: frame(side === "left" ? 0.2 : -0.2, 1.1, 0.3) }, align: "frame" } },
          { type: "goal", start: "moved", goal: { effector: { type: "hand", side, surface: "grip" }, target: { type: "world", transform: frame(side === "left" ? 0.2 : -0.2, 1.2, 0.4) }, align: "frame" } },
        ],
      },
    };
  }
  const act = action("fold", 0, 2, [gripPart("left", 0), gripPart("right", 4)], { grasped: 0.5, moved: 1.0, released: 1.5 });
  const ok = prepare([act], textileProps(false));
  assert.ok(ok.success, ok.success ? "" : JSON.stringify(ok.errors));
  assert.equal(ok.value.custody.length, 0);
  assert.deepEqual(ok.value.contacts.map((c) => c.support.kind === "prop" ? c.support.materialParticle : -1), [0, 4]);

  const anchoredAct = action("tie", 0, 2, [gripPart("left", 0, true), gripPart("right", 4, true)], { grasped: 0.5, moved: 1.0, released: 1.5 });
  assert.equal(prepare([anchoredAct], textileProps(false)).success, false);
  assert.ok(prepare([anchoredAct], textileProps(true)).success);

  // Rigid prop refuses material grip; duplicate particle refuses with conflict.
  const rigidProps: IRetainedProps = { declarations: [{ id: "cloth", frame: frame(0, 1, 0.3), points: {} }], sites: new Map() };
  assert.equal(prepare([act], rigidProps).success, false);
  const dup = action("dup", 0, 2, [gripPart("left", 0), gripPart("right", 0)], { grasped: 0.5, moved: 1.0, released: 1.5 });
  assert.equal(prepare([dup], textileProps(false)).success, false);
});
