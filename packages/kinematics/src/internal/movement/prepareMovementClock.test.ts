import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionMovementGait,
  IAutoMovieMotionMovementVehicle,
  IAutoMovieTransform,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { planTrajectory } from "../motion-path/timing/planTrajectory";
import { preparePerformanceClock } from "../performance/preparePerformanceClock";
import { bindEntity } from "./bindEntity";
import { prepareClinicalLimb } from "./prepareClinicalLimb";
import { prepareEntityRig } from "./prepareEntityRig";
import { prepareEntityClock } from "./prepareEntityClock";
import { prepareMovementClock } from "./prepareMovementClock";
import { prepareTow } from "./prepareTow";
import { publishFootfalls } from "./publishFootfalls";
import { sampleRoute } from "./sampleRoute";
import { stanceStation } from "./stanceStation";

const reference = { type: "reference", target: "supplied-model", id: "rig" } as const;
const x = { x: 1, y: 0, z: 0 };
const y = { x: 0, y: 1, z: 0 };
const z = { x: 0, y: 0, z: 1 };
const spin: IAutoMovieJoint = { type: "continuous", axis: x };
const steer: IAutoMovieJoint = { type: "revolute", axis: y, limit: { type: "range", min: -90, max: 90 } };
const free: IAutoMovieJoint = { type: "spherical", axes: { flexion: x, abduction: z, twist: y }, limit: { type: "free" } };

function at(x: number, y: number, z: number): IAutoMovieTransform {
  return { translation: { x, y, z }, rotation: Q.identity(), scale: { x: 1, y: 1, z: 1 } };
}

function rig(): IAutoMovieEntity {
  return { id: "rig", profile: null, sites: [], slots: [], effectors: [], bodies: [],
    rig: { id: "rig", bones: [{ bone: "body", parent: null, rest: at(0, 0, 0), joint: { type: "fixed" } }] } };
}

test("spring contact exchanges energy with flight and refuses a bottomed leg", () => {
  const course = { type: "hop", start: 3, mass: 0.2, stiffness: 120, leg: 0.18, apex: 0.15,
    distance: 0, count: 2, origin: { x: 0, y: 1, z: 0 } } as const;
  const clock = prepareEntityClock({ type: "entity", course });
  assert.ok(clock);
  // The compiler keeps a clock by its content, so a copy of its data plays alike.
  const body = bindEntity(structuredClone(clock), null);
  assert.ok(body?.root);
  assert.deepEqual(body.instants.map((i) => i.name),
    ["touchdown1", "takeoff1", "apex1", "touchdown2", "takeoff2", "apex2", "touchdown3"]);
  const launch = body.instants[1]!.time;
  const apex = body.instants[2]!.time;
  assert.ok(body.root((3 + launch) / 2).position.y < 1.18);
  // Metre-scale roundoff from subtracting the three-second epoch.
  assert.ok(Math.abs(body.root(apex).position.y - 1.33) < 1e-14);
  assert.ok(Math.abs(body.rate(launch)!.velocity.y + body.rate(3)!.velocity.y) < 1e-13);
  assert.deepEqual(body.root(body.end), body.root(3));
  assert.equal(prepareEntityClock({ type: "entity", course: { ...course, stiffness: 1 } }), null);
  assert.equal(prepareEntityClock({ type: "entity", course: { ...course, count: 1.5 } }), null);
});

test("a moving trail keeps its segment offsets and publishes one bounded stride", () => {
  const course = { type: "path", path: { points: [{ x: 0, y: 0, z: 0 }, z], join: "straight" },
    run: [{ time: 0, distance: 0.5 }, { time: 2, distance: 0.75 }] } as const;
  const stride = { type: "stride", start: 0, end: 2, frequency: 2, duty: 0.75, lag: 0.25,
    pairs: [{ left: "front" }, { left: "hind", right: "other" }] } as const;
  const trail = { type: "trail", links: [{ id: "head", length: 0.125 }, { id: "tail", length: 0.25 }] } as const;
  const clock = prepareEntityClock({ type: "entity", course, travels: [stride, trail] });
  assert.ok(clock);
  const body = bindEntity(structuredClone(clock), null);
  assert.ok(body);
  const cycle = body.cycles[0]!;
  assert.equal(cycle.count(3), 4);
  assert.equal(cycle.phase(-1), 0);
  assert.deepEqual(cycle.footfalls(1).map((foot) => foot.touchdown), [0.25, 0, 0.5]);
  assert.equal(body.frame("link", "tail", 1)?.position.z, 0.5);
  assert.equal(prepareEntityClock({ type: "entity", course, travels: [stride, stride] }), null);
  assert.equal(prepareEntityClock({ type: "entity", travels: [trail] }), null);
  assert.equal(prepareEntityClock({ type: "entity", travels: [{ ...stride, frequency: 0 }] }), null);
});

const gait: Omit<IAutoMovieMotionMovementGait, "model"> = {
  type: "legged", ground: { type: "plane", height: 2 },
  trajectory: { start: { x: 0, z: 0, heading: 0 }, time: 30,
    cruise: 1, startSpeed: 1, endSpeed: 1, legs: [{ kind: "straight", length: 10 }] },
  table: { reference: 1, scaling: "absolute", hysteresis: 0, order: ["walk"],
    limbs: [{ effector: "a", pair: "fore", side: "left" }, { effector: "b", pair: "hind", side: "right" }],
    follow: { fore: 0, hind: 0 }, gaits: { walk: {
      rows: [{ speed: 1, stride: 1, deviation: 0.1, stance: 0.5, hindStance: 0.25 }],
      phases: { a: 0, b: 0 }, lift: { fore: 0.1, hind: 0.1 }, fold: { fore: 0, hind: 0 },
      bob: 0, nod: { timing: "support", range: 0 },
    } } },
};

test("companions distinguish rank, world and leader offsets and delay on a slower course", () => {
  const leader = { ...gait, type: "legged" as const, model: reference, trajectory: {
    start: { x: 1, z: 2, heading: 90 }, cruise: 0.75, startSpeed: 0.75, endSpeed: 0.75,
    legs: [{ kind: "straight" as const, length: 6 }],
  } };
  const follow = prepareMovementClock({ ...gait, model: reference, trajectory: {
    type: "beside", leader, offset: { x: 1, z: -2 },
  } });
  const team = prepareMovementClock({ ...gait, model: reference, trajectory: {
    type: "hitched", leader, spacing: 2, spacings: -0.5, ranks: 1, length: 3, ahead: 0.25,
  } });
  const cut = prepareMovementClock({ ...gait, model: reference, trajectory: {
    type: "beside", leader, offset: { x: 1, z: -2 }, frame: "world", delay: 0.25,
  } });
  assert.ok(follow?.stride && team?.stride && cut?.stride);
  for (const [stride, x, z] of [[follow.stride, -1, 1], [team.stride, 4.25, 3], [cut.stride, 2, 0]] as const) {
    const point = sampleRoute(stride.route, stride.start + 1).frame.position;
    assert.ok(Math.abs(point.x - x - 0.75) < 1e-12 && Math.abs(point.z - z) < 1e-12);
    assert.equal(stride.period, 1);
  }
  assert.equal(cut.start, 0.25);
  assert.equal(cut.end, 8.25);
  assert.equal(follow.end, 8);
});

test("a measured footfall clock needs neither a model nor a ground reader", () => {
  const { trajectory, table } = gait;
  const clock = prepareMovementClock({ type: "footfalls", trajectory, table, body: { hip: 1, withers: 1 } });
  assert.ok(clock?.stride);
  const body = bindEntity(clock, null);
  assert.ok(body);
  const { cycle } = publishFootfalls(clock.stride);
  assert.equal(cycle.when(-1), 30);
  assert.equal(cycle.when(10), 40);
  assert.equal(cycle.when(11), Infinity);
  assert.equal(cycle.period(40), Infinity);
  assert.deepEqual(clock.stride.stances.at(-1), { effector: "b", count: 11, stride: 9, start: 40, end: 40.25 });
  assert.equal(body.instants.find((event) => event.name === "leftDiagonalOn9")?.time, 40);
  for (const time of [41, 33.5, 29, 33.5]) {
    assert.equal(body.pose(time).root.position.z, cycle.turns(time));
    assert.equal(body.cycles[0]!.phase(time), cycle.phase(time));
  }
});

test("speed marks select measured gaits and seek on the same changing footfall clock", () => {
  const walk = gait.table.gaits.walk!;
  const table = { ...gait.table, order: ["walk", "trot"], gaits: {
    walk: { ...walk, phases: { a: 0, b: 0.75 },
      rows: [...walk.rows, { ...walk.rows[0]!, speed: 2 }] },
    trot: { ...walk, change: { type: "speed" as const, speed: 1.5 },
      rows: [1.5, 2].map(speed => ({ speed, stride: 0.5, deviation: 0, stance: 0.2 })) },
  } };
  const trajectory = { start: { x: 0, z: 0, heading: 0 }, cruise: 2, startSpeed: 1,
    speeds: [1, 2], acceleration: 1,
    legs: [{ kind: "straight" as const, length: 2 }, { kind: "straight" as const, length: 5.5 }] };
  const clock = prepareMovementClock({ ...gait, model: reference, table, trajectory });
  assert.ok(clock?.stride);
  const { cycle, stances, instants } = publishFootfalls(clock.stride);
  assert.equal(clock.end, 5);
  assert.deepEqual(instants.filter(row => row.name.startsWith("gait:")), [{ name: "gait:walk-trot", time: 3 }]);
  assert.equal(cycle.period(3), 0.5);
  assert.equal(cycle.period(2.5), 1);
  assert.equal(cycle.footfalls(3)[1]!.touchdown, 0);
  assert.equal(cycle.footfalls(2.5)[1]!.touchdown, 0.75);
  assert.equal(stances.find(row => row.effector === "b" && row.start === 2.75)!.end, 2.8125);
  for (const time of [3.75, 3, 0.5, 5, 2.75, 3.75]) assert.equal(cycle.when(cycle.turns(time)), time);
  assert.equal(prepareMovementClock({ ...gait, model: reference, trajectory,
    table: { ...table, gaits: { ...table.gaits, trot: { ...table.gaits.trot, change: undefined } } } }), null);
});

test("the stance keeps its world contact during root travel and the swing clears the plane", () => {
  const animal = rig();
  for (const id of ["a", "b"]) {
    const side: number = id === "a" ? 1 : -1;
    animal.rig.bones.push(
      { bone: id, parent: "body", rest: at(side, 1, 0), joint: free },
      { bone: id + "knee", parent: id, rest: at(0, -0.5, 0.25), joint: free },
    );
    animal.effectors.push({ id, kind: "paw", link: id + "knee", chain: [id, id + "knee"],
      contact: { position: { x: 0, y: -0.5, z: -0.25 }, rotation: Q.identity() } });
  }
  const clock = prepareMovementClock({ ...gait, model: reference });
  assert.ok(clock?.stride);
  const { stances, cycle, strides } = publishFootfalls(clock.stride);
  assert.equal(strides[0]!.pairs[0]!.type, "diagonal");
  assert.deepEqual(stances.slice(0, 2).map((row) => row.end), [30.5, 30.25]);
  assert.equal(cycle.when(2.5), 32.5);
  assert.equal(cycle.phase(32.5), 0.5);
  const body = bindEntity(clock, animal, undefined, { dimensions: { withersHeight: 1 } });
  assert.ok(body);
  for (const t of [30.5, 30.1, 30, 30.25, 30.1]) {
    const planted = body.frame("effector", "a", t)!.position;
    assert.ok(Math.abs(planted.y - 2) < 1e-12 && Math.abs(planted.z - 0.25) < 1e-12);
  }
  assert.ok(Math.abs(body.frame("effector", "a", 30.75)!.position.y - 2.1) < 1e-12);
  assert.equal(body.pose(41).root.position.z, 10);
  const out = body.pose(31);
  const expected = structuredClone(out);
  out.root.position.y = 47;
  out.links.a!.w = 0;
  assert.deepEqual(body.pose(31), expected);
  assert.deepEqual(body.root!(31), expected.root);
  assert.equal(prepareMovementClock({ ...gait, model: reference, tempo: 2 }), null);
  assert.equal(prepareMovementClock({ ...gait, model: reference, lean: true }), null);
});

test("a folded digit lands about the limb attachment and respects its measured flexion", () => {
  const animal = rig();
  const hinge: IAutoMovieJoint = { ...free, limit: { type: "clinical", constraint: {
    flexion: { min: -30, max: 30 }, abduction: null, twist: null,
  } } };
  for (const id of ["a", "b"]) {
    const side = id === "a" ? 1 : -1;
    const chain = [id, id + "knee", id + "cannon", id + "digit"];
    animal.rig.bones.push(
      { bone: id, parent: "body", rest: at(side, 1, side), joint: free },
      { bone: id + "knee", parent: id, rest: at(0, -0.5, 0.25), joint: free },
      { bone: id + "cannon", parent: id + "knee", rest: at(0, -0.25, -0.25), joint: hinge },
      { bone: id + "digit", parent: id + "cannon", rest: at(0, -0.125, -0.125), joint: free },
    );
    animal.effectors.push({ id, kind: "paw", link: id + "digit", chain,
      swingFold: { link: id + "cannon", direction: 1 },
      contact: { position: { x: 0, y: -0.125, z: 0 }, rotation: Q.identity() } });
  }
  function fitted(fold: number) {
    const table = { ...gait.table, gaits: { walk: { ...gait.table.gaits.walk!, fold: { fore: fold, hind: fold } } } };
    const clock = prepareMovementClock({ ...gait, table, model: reference });
    assert.ok(clock);
    return bindEntity(clock, animal, undefined, { dimensions: { withersHeight: 1 } });
  }
  const body = fitted(25);
  assert.ok(body);
  for (const t of [30.5, 30, 30.25]) {
    const point = body.frame("effector", "a", t)!.position;
    assert.ok(Math.abs(point.z - 1.25) < 1e-12 && Math.abs(point.y - 2) < 1e-12);
  }
  assert.ok(Math.abs(body.frame("effector", "a", 30.75)!.position.y - 2.1) < 1e-12);
  assert.equal(fitted(31), null);
});

test("clinical follow keeps prescribed flexion while the shoulder reaches across the course", () => {
  assert.equal(stanceStation(1, 4, 2), 2.5);
  assert.equal(stanceStation(2, 1, -4), -1);
  const animal = rig();
  const joint: IAutoMovieJoint = { ...free, limit: { type: "clinical", constraint: {
    flexion: { min: -30, max: 30 }, abduction: { min: -20, max: 20 }, twist: null,
  } } };
  animal.rig.bones.push({ bone: "blade", parent: "body", rest: at(0, 1, 0), joint });
  animal.effectors.push({ id: "foot", kind: "paw", link: "blade", chain: ["blade"],
    contact: { position: { x: 0, y: -1, z: 0 }, rotation: Q.identity() } });
  const rigged = prepareEntityRig(animal, new Set())!.prepared;
  const root = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
  const solve = prepareClinicalLimb(animal, rigged.pose({ root, links: {}, travels: {} }), animal.effectors[0]!)!;
  const blade = Q.prepareAxisAngle(x)(10);
  const links = { blade: Q.identity() };
  const target = rigged.pose({ root, links: { blade: Q.multiply(Q.prepareAxisAngle(z)(15), blade) },
    travels: {} }).effectors.foot!.position;
  assert.equal(solve(target, links, { blade }), null);
  const point = rigged.pose({ root, links, travels: {} }).effectors.foot!.position;
  assert.ok(Math.hypot(point.x - target.x, point.y - target.y, point.z - target.z) <= Math.sqrt(Number.EPSILON));
  assert.ok(solve({ ...target, x: 1 }, links, { blade }));
});

test("Ackermann front cotangents encode the measured track and rear turns differ by swept heading", () => {
  const car = rig();
  car.rig.bones.push({ bone: "column", parent: "body", rest: at(0, 0, 0), joint: steer });
  const gear: IAutoMovieVehicleAckermann = { type: "ackermann", wheelbase: 2.5, rear: 0, track: 1.5,
    ratio: 1, lock: 90, column: "column", wheels: [] };
  for (const side of ["L", "R"]) {
    const offset: number = side === "L" ? 0.75 : -0.75;
    car.rig.bones.push(
      { bone: side, parent: "body", rest: at(offset, 0.5, 2.5), joint: steer },
      { bone: side + "front", parent: side, rest: at(0, 0, 0), joint: spin },
      { bone: side + "rear", parent: "body", rest: at(offset, 0.5, 0), joint: spin },
    );
    gear.wheels.push({ spin: side + "front", steer: side, radius: 0.5 }, { spin: side + "rear", radius: 0.5 });
  }
  const guide: IAutoMovieMotionMovementVehicle["guide"] = { type: "trajectory",
    trajectory: { start: { x: 0, z: 0, heading: 0 }, cruise: 1, startSpeed: 1, endSpeed: 1,
      legs: [{ kind: "turn", radius: 10, angle: 90 }] } };
  const clock = prepareMovementClock({ type: "vehicle", model: reference, guide });
  assert.ok(clock);
  const body = bindEntity(clock, car, undefined, { gear });
  assert.ok(body);
  const angles = body.pose(clock.end).travels;
  const cot = (degrees: number): number => 1 / Math.tan(degrees * Math.PI / 180);
  assert.ok(Math.abs(cot(angles.R!) - cot(angles.L!) - 0.6) < 1e-12);
  assert.ok(Math.abs(cot(angles.column!) - 4) < 1e-12);
  assert.ok(Math.abs(angles.Rrear! - angles.Lrear! - 270) < 1e-12);
  assert.equal(bindEntity(clock, car, undefined, { gear: { ...gear, lock: 1 } }), null);
});

test("timed differential travel uses the unwrapped tangent and the authored time origin", () => {
  const chair = rig();
  chair.rig.bones.push({ bone: "L", parent: "body", rest: at(0.5, 0.5, 0), joint: spin },
    { bone: "R", parent: "body", rest: at(-0.5, 0.5, 0), joint: spin });
  const clock = prepareMovementClock({ type: "vehicle", model: reference, guide: { type: "trajectory",
    trajectory: { kind: "timed", samples: [
      { time: 30, x: 0, z: 0 }, { time: 35, x: 1, z: 5 }, { time: 40, x: 4, z: 10 },
    ] } } });
  assert.ok(clock);
  const body = bindEntity(clock, chair, undefined, { gear: { type: "differential", rear: 0,
    wheels: [{ spin: "L", radius: 0.5 }, { spin: "R", radius: 0.5 }] } });
  assert.ok(body);
  for (const t of [40, 31, 36, 31, 30]) {
    const { travels, root } = body.pose(t);
    assert.ok(Math.abs(root.position.z - (t - 30)) < 1e-12);
    const forward = Q.rotateVector(root.rotation, z);
    const heading: number = Math.atan2(forward.x, forward.z);
    assert.ok(Math.abs((travels.R! - travels.L!) * Math.PI / 360 - heading) < 1e-12);
  }
});

test("keyed shaft speed integrates through a reversal independently of sample order", () => {
  const machine = rig();
  machine.rig.bones.push({ bone: "shaft", parent: "body", rest: at(0, 0, 0), joint: spin });
  const clock = prepareMovementClock({ type: "entity", model: reference, start: -2, end: 2,
    travels: [{ type: "rate", link: "shaft", axis: x, unit: "rad/s",
      keys: [-2, -1, 0, 1, 2].map((time) => ({ at: { time }, rate: time })) }] });
  assert.ok(clock);
  const body = bindEntity(clock, machine);
  assert.ok(body);
  for (const [t, radians] of [[2, 0], [0, -2], [-1, -1.5], [-2, 0], [1, -1.5]] as const)
    assert.ok(Math.abs(body.pose(t).travels.shaft! * Math.PI / 180 - radians) < 1e-12);
  assert.equal(prepareMovementClock({ type: "entity", model: reference, start: 0, end: 2,
    travels: [{ type: "rate", link: "shaft", axis: x, unit: "rpm",
      keys: [{ at: "start", rate: 0 }, { at: { leg: 1 }, rate: 60 }] }] }), null);
});

test("a rolling joint begins at the actual slide coordinate and holds after the stop", () => {
  const machine = rig();
  machine.rig.bones.push({ bone: "wheel", parent: "body", rest: at(0, 0, 0), joint: spin },
    { bone: "slide", parent: "body", rest: at(0, 0, 0),
      joint: { type: "prismatic", axis: z, limit: { type: "range", min: 0, max: 4 } } });
  const clock = prepareMovementClock({ type: "entity", model: reference, travels: [
    { type: "track", link: "slide", profile: { type: "linear", start: 0, end: 4, from: 0, to: 4 } },
    { type: "roll", along: "slide", links: ["wheel"], diameter: 2, start: 1 },
  ] });
  assert.ok(clock);
  const body = bindEntity(clock, machine);
  assert.ok(body);
  assert.equal(body.pose(0.5).travels.wheel, 0);
  assert.ok(Math.abs(body.pose(5).travels.wheel! * Math.PI / 180 - 3) < 1e-12);
  assert.equal(prepareMovementClock({ type: "entity", model: reference, travels: [
    { type: "track", link: "slide", profile: { type: "trapezoid", start: 1e30, from: 0, to: 1, rate: 1, acceleration: 1 } },
  ] }), null);
});

test("a serialized flight shares the exact leg boundary with its shaft ramp", () => {
  const machine = rig();
  machine.rig.bones.push({ bone: "shaft", parent: "body", rest: at(0, 0, 0), joint: spin });
  const clock = prepareMovementClock({ type: "entity", model: reference, course: {
    type: "flight", start: { position: { x: 0, y: 3, z: 0 }, speed: 10, time: 2, heading: 0, climb: 0 },
    acceleration: 1, deceleration: 1, legs: [
      { type: "climb", length: 20, speed: 10, angle: 0 },
      { type: "climb", length: 10, speed: 10, angle: 0 },
    ],
  }, travels: [{ type: "rate", link: "shaft", axis: x, unit: "rpm",
    keys: [{ at: "start", rate: 0 }, { at: { leg: 1 }, rate: 60 }] }] });
  assert.ok(clock);
  const body = bindEntity(structuredClone(clock), machine);
  assert.ok(body);
  assert.equal(body.start, 2);
  assert.equal(body.end, 5);
  assert.equal(body.pose(5).travels.shaft, 720);
  assert.equal(body.pose(4).travels.shaft, 360);
  assert.ok(body.root);
  assert.equal(body.root(4).position.z, 20);
  assert.equal(body.root(1).position.z, 0);
  assert.equal(body.root(6).position.z, 30);
});

test("a bicycle rolls on the eased ride, retains its gearing and refuses excess lean", () => {
  const bicycle = rig();
  for (const [bone, z] of [["front", 0.6], ["rear", -0.4], ["crank", 0]] as const)
    bicycle.rig.bones.push({ bone, parent: "body", rest: at(0, 0.3, z), joint: spin });
  const guide: IAutoMovieMotionMovementVehicle["guide"] = { type: "trajectory", trajectory: {
    start: { x: 0, z: 0, heading: 0 }, time: 5.6, cruise: 0.5, acceleration: 0.6, deceleration: 0.6,
    transition: 0.5, legs: [
      { kind: "straight", length: 1.2 }, { kind: "turn", radius: 3, angle: 15 }, { kind: "straight", length: 0.6 },
    ],
  } };
  const clock = prepareMovementClock({ type: "vehicle", model: reference, guide });
  assert.ok(clock);
  const gear = { type: "two-wheel" as const, wheelbase: 1, rear: 0.4, lean: 35,
    wheels: [{ spin: "front", radius: 0.3 }, { spin: "rear", radius: 0.3 }],
    chain: { crank: "crank", driven: "rear", gears: [{ chainring: 34, sprocket: 17 }] } };
  const body = bindEntity(structuredClone(clock), bicycle, undefined, { gear });
  assert.ok(body);
  const finish = body.pose(clock.end);
  const planned = planTrajectory(guide.trajectory);
  assert.ok(planned.success);
  let reads = 0;
  const trajectory = { ...planned.value, at(t: number) { ++reads; return planned.value.at(t); } };
  const measured = bindEntity(clock, bicycle, undefined, { gear, trajectory });
  assert.ok(measured);
  reads = 0;
  assert.deepEqual(measured.pose(clock.end), finish);
  assert.equal(reads, 1);
  reads = 0;
  const easing = trajectory.easements[0]!;
  const middle = trajectory.when(easing.from + easing.span / 2);
  assert.deepEqual(measured.pose(middle), body.pose(middle));
  // One root sample and one shared ten-point rule for both wheels and the crank.
  assert.equal(reads, 11);
  reads = 0;
  measured.pose(clock.start + 0.1);
  assert.equal(reads, 1);
  assert.equal(finish.travels.crank, finish.travels.rear! / 2);
  assert.ok(finish.travels.front! > finish.travels.rear!);
  assert.equal(body.pose(clock.start).travels.crank, 0);
  assert.deepEqual(body.pose(clock.end), finish);
  assert.ok(body.pose(clock.start + 3.6).root.rotation.z < 0);
  assert.equal(bindEntity(clock, bicycle, undefined, { gear: { ...gear, lean: 0.1 } }), null);
  assert.equal(bindEntity(clock, bicycle, undefined, { gear: { ...gear, wheels: [gear.wheels[0]!] } }), null);
});

test("the tow keeps the scaled leader's clock through a scoped model edit", () => {
  const leader = { ...gait, model: reference, table: { ...gait.table, scaling: undefined } };
  const source = { type: "vehicle", model: { ...reference, id: "cart" },
    guide: { type: "leader", leader, site: "hitch" } } as const;
  const key = preparePerformanceClock.key(reference);
  const facts = { stations: [], measures: [], withers: { [key]: 1 } };
  const clock = preparePerformanceClock(source, facts);
  assert.ok(clock);
  assert.deepEqual([clock.start, clock.end], [30, 40]);
  assert.equal(preparePerformanceClock(source, { ...facts, withers: { [key]: 4 } }), null);
  assert.equal(preparePerformanceClock({ ...source, guide: { ...source.guide, start: 29 } }, facts), null);
});

test("the chariot and planted limbs follow the braking clock through the halt", () => {
  const trajectory = { start: { x: 0, z: 0, heading: 0 }, cruise: 0.8, startSpeed: 0.8,
    deceleration: 0.8, legs: [{ kind: "straight" as const, length: 4 }] };
  const clock = prepareMovementClock({ type: "vehicle", model: reference, guide: { type: "trajectory", trajectory } });
  assert.ok(clock);
  const cart = rig();
  cart.rig.bones.push({ bone: "L", parent: "body", rest: at(0.5, 0.5, 0), joint: spin },
    { bone: "R", parent: "body", rest: at(-0.5, 0.5, 0), joint: spin });
  const gear = { type: "towed" as const, axle: { x: 0, y: 0.5, z: 0 }, coupling: { x: 0, y: 1, z: 2 },
    wheels: [{ spin: "L", radius: 0.5 }, { spin: "R", radius: 0.5 }] };
  const body = bindEntity(clock, cart, undefined, { gear });
  assert.ok(body);
  assert.equal(body.end, 5.5);
  assert.equal(body.pose(5).root.position.z, 3.9);
  assert.equal(body.pose(6).travels.L, 8 * 180 / Math.PI);
  assert.equal(bindEntity(clock, cart, undefined, { gear: { ...gear, axle: { ...gear.axle, z: 1 } } }), null);
  let reads = 0;
  const leader = { ...body, frame: (_type: string, id: string, t: number) => {
    ++reads;
    return id === "hitch" ? { position: { x: 0, y: 1 + t / 10, z: t }, rotation: Q.identity() } : null;
  } };
  const base = bindEntity({ ...clock, source: { type: "entity" } }, cart);
  assert.ok(base);
  const drawn = prepareTow(leader, "hitch", 0, base, cart, gear);
  reads = 0;
  const first = drawn.pose(3);
  const center = drawn.frame("link", "L", 3)!.position;
  assert.equal(reads, 1);
  assert.ok(Math.abs(center.y - 0.5) < 1e-12);
  const delta = Q.rotateVector(first.root.rotation, gear.coupling);
  assert.ok(Math.abs(first.root.position.y + delta.y - 1.3) < 1e-12);
  assert.ok(Math.abs(first.root.position.z + delta.z - 3) < 1e-12);
  drawn.pose(0);
  assert.deepEqual(drawn.pose(3), first);
  assert.throws(() => prepareTow(leader, "absent", 0, base, cart, gear), /hitch/);
  const animal = rig();
  for (const id of ["a", "b"]) {
    const side = id === "a" ? 1 : -1;
    animal.rig.bones.push(
      { bone: id, parent: "body", rest: at(side, 1, 0), joint: free },
      { bone: id + "knee", parent: id, rest: at(0, -0.5, 0.25), joint: free },
    );
    animal.effectors.push({ id, kind: "paw", link: id + "knee", chain: [id, id + "knee"],
      contact: { position: { x: 0, y: -0.5, z: -0.25 }, rotation: Q.identity() } });
  }
  const table = structuredClone(gait.table);
  const walk = table.gaits["walk"]!;
  walk.rows = [...walk.rows, { ...walk.rows[0]!, speed: 2 }];
  for (const course of [trajectory, { ...trajectory, legs: [{ kind: "turn" as const, angle: 90, radius: 5 }] }]) {
    const plan = prepareMovementClock({ ...gait, table, model: reference, trajectory: course });
    assert.ok(plan);
    const walker = bindEntity(plan, animal, undefined, { dimensions: { withersHeight: 1 } });
    assert.ok(walker);
    const point = walker.frame("effector", "a", 5)!.position;
    for (const t of [5.5, 5.1, 5.3, 5.5]) {
      const held = walker.frame("effector", "a", t)!.position;
      assert.ok(Math.hypot(held.x - point.x, held.y - 2, held.z - point.z) < 1e-12);
    }
  }
});

test("prepareClinicalLimb converges to machine precision near a joint stop under adaptive LM damping", () => {
  const clinicalJoint = (minFlex: number, maxFlex: number, minAbd: number, maxAbd: number): IAutoMovieJoint => ({
    type: "spherical",
    axes: { flexion: x, abduction: z, twist: y, rotationOrder: "flexion-abduction-twist" },
    locked: ["twist"],
    limit: {
      type: "clinical",
      constraint: {
        flexion: { min: minFlex, max: maxFlex },
        abduction: { min: minAbd, max: maxAbd },
        twist: { min: 0, max: 0 },
      },
    },
  });
  const entity: IAutoMovieEntity = {
    id: "clinical-lm",
    profile: null,
    sites: [],
    slots: [],
    bodies: [],
    effectors: [
      {
        id: "foot",
        kind: "hoof",
        link: "lower",
        chain: ["upper", "lower"],
        contact: { position: { x: 0, y: -0.5, z: 0 }, rotation: Q.identity() },
      },
    ],
    rig: {
      id: "clinical-lm",
      bones: [
        { bone: "body", parent: null, rest: at(0, 0, 0), joint: { type: "fixed" } },
        { bone: "upper", parent: "body", rest: at(0, 1, 0), joint: clinicalJoint(-40, 40, -10, 10) },
        { bone: "lower", parent: "upper", rest: at(0, -0.5, 0), joint: clinicalJoint(-15, 90, 0, 0) },
      ],
    },
  };
  const prepared = prepareEntityRig(entity, new Set())!;
  const rest = prepared.prepared.pose({ root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }, links: {}, travels: {} });
  const solve = prepareClinicalLimb(entity, rest, entity.effectors[0]!)!;
  // Construct a reachable point with upper abduction pinned right at its +10 deg stop.
  const qUpper = Q.multiply(Q.prepareAxisAngle(x)(22), Q.prepareAxisAngle(z)(10));
  const qLower = Q.prepareAxisAngle(x)(35);
  const targetPosed = prepared.prepared.pose({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
    links: { upper: qUpper, lower: qLower },
    travels: {},
  });
  const target = targetPosed.effectors.foot!.position;
  const links: Record<string, { x: number; y: number; z: number; w: number }> = {};
  const residual = solve(target, links);
  assert.equal(residual, null, `expected exact convergence near stop, got ${JSON.stringify(residual)}`);
  const verified = prepared.prepared.pose({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
    links,
    travels: {},
  });
  const actual = verified.effectors.foot!.position;
  assert.ok(Math.hypot(actual.x - target.x, actual.y - target.y, actual.z - target.z) < 1e-7);
});
