import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";
import { prepareAerialClock } from "./prepareAerialClock";
import { prepareAerialTrack } from "./prepareAerialTrack";
import { prepareAerialTurn } from "./prepareAerialTurn";

const entry: Frame = { position: { x: 1, y: 0, z: 2 }, rotation: Q.identity() };
// Roundoff from clinical FK, film time translation and metre-scale curves.
const tolerance: number = 1e-12;

function athlete(observe?: () => void): IRig {
  function segment(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number): IAutoMovieBone {
    return { bone, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z: 0 } } };
  }
  const skeleton: IAutoMovieSkeleton = { id: "jumper", bones: [
    segment("hips", null, 0, 1),
    segment("leftUpperLeg", "hips", 0.125, 0), segment("leftLowerLeg", "leftUpperLeg", 0, -0.375),
    segment("leftFoot", "leftLowerLeg", 0, -0.5),
    segment("rightUpperLeg", "hips", -0.125, 0), segment("rightLowerLeg", "rightUpperLeg", 0, -0.375),
    segment("rightFoot", "rightLowerLeg", 0, -0.5),
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const sole: Frame = { position: { x: 0, y: -0.125, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } };
  const ball: Frame = { ...sole, position: { ...sole.position, z: 0.125 } };
  return {
    skeleton, hipHeight: 1, parents: new Map(skeleton.bones.map((b) => [b.bone, b.parent])),
    sites: new Map<string, { bone: IAutoMovieBone["bone"]; frame: Frame }>([
      ["soleLeft", { bone: "leftFoot", frame: sole }], ["soleRight", { bone: "rightFoot", frame: sole }],
      ["ballLeft", { bone: "leftFoot", frame: ball }], ["ballRight", { bone: "rightFoot", frame: ball }],
    ]),
    resolve(pose) {
      observe?.();
      return K.indexResolvedBones(resolve(pose));
    },
  };
}

function action(parts: readonly IHumanAction.Part[], times: Record<string, number>, cut = times.end!): IHumanAction {
  return { parts, row: {
    action: "jump", performer: "a", program: "jump", occurrence: { root: "jump", path: [], iterations: [] },
    role: null, overlay: null, entry: times.start!, interval: { start: times.start!, end: cut },
    entryBase: "standing", exitBase: "standing", defaults: [], variations: [], requested: undefined,
    events: [], decisive: null, instants: Object.entries(times).map(([name, filmSecond]) => ({ name, filmSecond })),
  } };
}

test("the planted crouch, ballistic arc and landing meet at the same position and velocity", () => {
  const launch: IAutoMovieMotionHumanFlightCourse = { type: "course", start: "support", duration: 0.5 };
  const parts: IHumanAction.Part[] = [
    { type: "flightTakeoff", props: { start: "start", time: "takeoff", lowest: "low", arms: false,
      launch, feet: "both", depth: 90 } },
    { type: "flight", props: { start: "takeoff", end: "touch", launch, landing: "feet" } },
    { type: "flightLand", props: { time: "touch", end: "end" } },
  ];
  const clock = prepareAerialClock({ entry, parts });
  assert.ok(clock.success);
  const times = { start: 3, low: 3.25, takeoff: 3.5, touch: 4, end: 4.5 };
  let reads: number = 0;
  const track = prepareAerialTrack(clock.value, athlete(() => ++reads), action(parts, times), []);
  assert.ok(track.success);
  const { at, contacts, footfalls } = track.value;
  assert.equal(contacts.length, 4);
  assert.equal(footfalls.length, 2);
  assert.ok(vclose(footfalls[0]!.point, { x: 1.125, y: 0, z: 2 }, tolerance));
  assert.ok(nclose(footfalls[0]!.velocity.y, -Gravity.STANDARD / 4, tolerance));
  for (const time of [4, 3.5, 4, 3.5]) {
    assert.ok(vclose(at(time, false).root.position, entry.position, tolerance));
    assert.ok(vclose(at(time, true).velocity!, at(time, false).velocity!, tolerance));
  }
  assert.ok(at(3.5, true).limbs.leftLeg?.planted);
  assert.equal(at(3.5, false).limbs.leftLeg, undefined);
  assert.equal(at(4, true).limbs.rightLeg, undefined);
  assert.ok(at(4, false).limbs.rightLeg?.planted);
  // A 3-4-5 triangle at ninety degrees shortens the leg by two eighths.
  assert.ok(nclose(at(3.25, false).root.position.y, -0.25, tolerance));
  assert.ok(at(4.125, false).root.position.y < 0);
  assert.ok(vclose(at(4.5, true).root.position, entry.position, tolerance));
  assert.equal(reads, 1);
  const prefix = prepareAerialTrack(clock.value, athlete(), action(parts, times, 3.75), []);
  assert.ok(prefix.success);
  assert.equal(prefix.value.footfalls.length, 0);
  assert.ok(prefix.value.contacts.every((contact) => contact.end <= 3.5));
  assert.ok(vclose(prefix.value.at(3.75, true).root.position, at(3.75, false).root.position, tolerance));
  assert.ok(!prepareAerialTrack(clock.value, athlete(), action(parts, { ...times, touch: 4.125 }), []).success);
});

test("a shallow vertical push fits its extension, and goes deeper where its low point is named", () => {
  const launch = { type: "course", start: "support", apex: 0.45 } as const;
  for (const feet of ["both", "left", "right"] as const) {
    const push = { start: "start", time: "takeoff", launch, feet, depth: 55, arms: false } as const;
    const parts: IHumanAction.Part[] = [
      { type: "flightTakeoff", props: push },
      { type: "flight", props: { start: "takeoff", end: "touch", launch, landing: "feet" } },
    ];
    const clock = prepareAerialClock({ entry, parts });
    assert.ok(clock.success);
    const end = 0.45 + clock.value.seconds;
    const times = { start: 0, low: 0.25, takeoff: 0.45, touch: end, end };
    const track = prepareAerialTrack(clock.value, athlete(), action(parts, times), []);
    assert.ok(track.success);
    const at = track.value.at;
    assert.ok(nclose(at(0.45, true).velocity!.y, Math.sqrt(2 * Gravity.STANDARD * 0.45), tolerance));
    assert.ok(nclose(at(0.45 + clock.value.seconds / 2, false).root.position.y, 0.45, tolerance));
    parts[0] = { type: "flightTakeoff", props: { ...push, lowest: "low" } };
    const named = prepareAerialTrack(clock.value, athlete(), action(parts, times), []);
    assert.ok(named.success);
    assert.ok(named.value.knots.includes(times.low));
    // The cubic from rest to speed v over T that never turns back covers v T / 3,
    // which is farther than a knee of 55 degrees lets the hips down here.
    const low = named.value.at(times.low, false);
    assert.ok(nclose(low.root.position.y, -clock.value.launch.y * (times.takeoff - times.low) / 3, tolerance));
    assert.ok(nclose(low.velocity!.y, 0, tolerance));
    assert.ok(nclose(named.value.at(times.takeoff, true).velocity!.y, clock.value.launch.y, tolerance));
  }
});

test("a standing leap drives from the low point and reuses the fitted launch across seeks", () => {
  const end = { type: "world", transform: { ...entry, position: { ...entry.position, z: 3.5 } } } as const;
  const launch: IAutoMovieMotionHumanFlightCourse = { type: "course", start: "support", end, apex: 0.3 };
  const pushSeconds = 0.672;
  const parts: IHumanAction.Part[] = [
    { type: "flightTakeoff", props: { start: "start", time: "up", launch, feet: "both", stroke: { preferred: 70, maximum: 130 }, arms: false } },
    { type: "flight", props: { start: "up", end: "end", launch, landing: "feet" } },
  ];
  const clock = prepareAerialClock({ entry, parts, pushSeconds });
  assert.ok(clock.success);
  const times = { start: 0, up: pushSeconds, end: pushSeconds + clock.value.seconds };
  let reads = 0;
  const result = prepareAerialTrack(clock.value, athlete(() => ++reads), action(parts, times), []);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const { at } = result.value;
  const low = at(2 * pushSeconds / 3, false);
  assert.ok(nclose(low.root.position.z, entry.position.z, tolerance));
  assert.ok(nclose(low.velocity!.z, 0, tolerance));
  assert.ok(nclose(at(times.up, true).root.position.z,
    entry.position.z + clock.value.launch.z * pushSeconds / 6, tolerance));
  assert.ok(vclose(at(times.up, true).velocity!, at(times.up, false).velocity!, tolerance));
  assert.ok(vclose(at(times.end, true).root.position, end.transform.position, tolerance));
  for (let i = 120; i >= 0; --i) assert.ok(at(times.end * i / 120, false).limbs.leftLeg);
  assert.equal(reads, 1);
});

test("a heel rise fixes the ball of the foot in world space until release", () => {
  const launch: IAutoMovieMotionHumanFlightCourse = { type: "course", start: "support", duration: 0.4 };
  const parts: IHumanAction.Part[] = [
    { type: "flightTakeoff", props: { start: "start", time: "up", launch, feet: "both",
      depth: 90, arms: false, heel: 30, descent: 0.5 } },
    { type: "flight", props: { start: "up", end: "end", launch, landing: "feet" } },
  ];
  const clock = prepareAerialClock({ entry, parts });
  assert.ok(clock.success);
  const track = prepareAerialTrack(clock.value, athlete(), action(parts, { start: 1, up: 1.5, end: 1.9 }), []);
  assert.ok(track.success);
  const { at } = track.value;
  const ankle = at(1.5, true).limbs.leftLeg!;
  assert.ok(ankle.point.y > 0.125);
  assert.ok(vclose(ankle.point, at(1.5, false).limbs.leftLeg!.point, tolerance));
  for (const time of [1.5, 1.375, 1.25]) {
    const foot = at(time, time === 1.5).limbs.leftLeg!;
    const site = Rigid.preparePoint({ position: foot.point, rotation: foot.rotation! })(foot.contact!);
    assert.ok(vclose(site, { x: 1.125, y: 0, z: 2.125 }, tolerance));
  }
});

test("a separate landing absorbs the actual incoming velocity and uses only the selected foot", () => {
  const parts: IHumanAction.Part[] = [{ type: "flightLand", props: { time: "start", end: "end", feet: "right" } }];
  const velocity = { x: 0, y: -1, z: 0 };
  const clock = prepareAerialClock({ entry, parts, velocity });
  assert.ok(clock.success);
  const plan = action(parts, { start: 8, end: 9 });
  const track = prepareAerialTrack(clock.value, athlete(), plan, []);
  assert.ok(track.success);
  assert.deepEqual(track.value.contacts.map((row) => row.part), ["rightFoot"]);
  assert.ok(vclose(track.value.at(8, false).velocity!, velocity, tolerance));
  assert.ok(nclose(track.value.at(9, true).velocity!.y, 0, tolerance));
  assert.ok(!prepareAerialClock({ entry, parts }).success);
  assert.ok(!prepareAerialTrack(clock.value, { ...athlete(), sites: new Map() }, plan, []).success);
});

test("vertical drag changes sign at the apex and never depends on seek order", () => {
  const parts: IHumanAction.Part[] = [{ type: "flightFall", props: { start: "start", end: "end", drag: 1,
    velocity: { x: 0, y: 3, z: 0 } } }];
  const clock = prepareAerialClock({ entry: { ...entry, position: { ...entry.position, y: 5 } },
    parts, measure: () => 60 });
  assert.ok(clock.success);
  const end = clock.value.seconds;
  const track = prepareAerialTrack(clock.value, athlete(), action(parts, { start: 0, end }), []);
  assert.ok(track.success);
  const { at } = track.value;
  assert.ok(at(end, true).velocity!.y < 0);
  // Drag turns the body sooner and lower than the vacuum apex.
  const vacuum = 3 / Gravity.STANDARD;
  const early = at(0.9 * vacuum, false);
  assert.ok(early.root.position.y > 5);
  assert.ok(early.root.position.y < 5 + 9 / (2 * Gravity.STANDARD));
  assert.ok(at(vacuum, true).velocity!.y < 0);
  assert.ok(early.velocity!.y > 0);
  assert.ok(nclose(at(end, true).root.position.y, 0, tolerance));
});

/** The jumper with a 0.2 m ball of a trunk and its mass. */
function keeper(observe?: () => void): IRig {
  return {
    ...athlete(observe),
    geometry: {
      joints: [],
      segments: [{
        bone: "hips",
        shapes: [{
          id: "torso", kind: "sphere",
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
          radius: 0.2, material: "",
        }],
      }],
    },
    segments: {
      id: "keeper", mass: 75, centerOfMass: { x: 0, y: 1, z: 0 }, provenance: "Keeper test",
      segments: [{
        bone: "hips", mass: 75, neutral: { position: { x: 0, y: 1, z: 0 }, rotation: Q.identity() },
        centerOfMass: { x: 0, y: 0, z: 0 }, shapes: [],
        inertia: { x: 10, y: 2, z: 10 }, inertiaRotation: Q.identity(),
      }],
      joints: [],
    },
  };
}

test("a mat takes a body that lands on its back, carries it on a little and holds it at its static depth", () => {
  const surface = 0.6;
  const mat = { type: "site", entity: "mat", site: "surface" } as const;
  const frame: Frame = { position: { x: 1, y: surface, z: 0 }, rotation: Q.identity() };
  function jump(travel: number): IHumanAction.Part[] {
    return [
      { type: "flight", props: { start: "start", end: "touchdown", launch: { x: 0, y: 4, z: -2 }, land: mat, landing: "body",
        landingPlacement: "height", turns: { axis: "transverse", somersaults: -0.25 }, shape: { trunk: { pitch: 0 } } } },
      { type: "flightLand", props: { time: "touchdown", end: "end", feet: "back",
        on: { kind: "prop", subject: "mat", point: "surface", carries: false },
        give: { type: "cushion", frequency: 2, travel } } },
    ];
  }
  const input = { entry, rig: keeper(), center: { x: 0, y: 1, z: 0 }, station: () => frame };
  assert.ok(!prepareAerialClock({ ...input, parts: jump(0.01) }).success);
  const clock = prepareAerialClock({ ...input, parts: jump(0.5) });
  assert.ok(clock.success, clock.success ? undefined : JSON.stringify(clock.errors));
  const touchdown: number = clock.value.seconds;
  const times = { start: 0, touchdown, end: touchdown + 1.5 };
  const track = prepareAerialTrack(clock.value, keeper(), action(jump(0.5), times), [], () => frame);
  assert.ok(track.success, track.success ? undefined : JSON.stringify(track.errors));
  const { at, contacts } = track.value;
  assert.deepEqual(contacts.map(({ part, kind, start }) => [part, kind, start]), [["back", "lie", touchdown]]);
  // The hips lie one trunk radius over the mat as it takes them.
  assert.ok(nclose(at(touchdown, false).root.position.y, surface + 0.2, 1e-6));
  assert.ok(vclose(at(touchdown, false).root.position, at(touchdown, true).root.position, 1e-6));
  assert.ok(vclose(at(touchdown, false).velocity!, clock.value.impact, tolerance));
  const depths = Array.from({ length: 151 }, (_, i) => surface + 0.2 - at(touchdown + i / 100, false).root.position.y);
  assert.ok(Math.max(...depths) > 0.05 && Math.max(...depths) < 0.5);
  const still = at(times.end, true);
  assert.ok(vclose(still.root.position, clock.value.exit.position, 1e-3));
  assert.ok(vclose(still.velocity!, { x: 0, y: 0, z: 0 }, 1e-2));
  // A window that ends while the body still sinks is not a landing.
  const cut = prepareAerialTrack(clock.value, keeper(), action(jump(0.5), { ...times, end: touchdown + 0.1 }), [], () => frame);
  assert.ok(!cut.success);
});

/** The jumper with two arms that hang 0.6 m from the shoulders and end in a 0.05 m ball. */
function diver(): IRig {
  const base = keeper();
  const arm = (side: "left" | "right", x: number): IAutoMovieBone[] => [
    { bone: `${side}UpperArm`, parent: "hips", constraint: null, rest: { ...Transform.identity(), translation: { x, y: 0.5, z: 0 } } },
    { bone: `${side}Hand`, parent: `${side}UpperArm`, constraint: null, rest: { ...Transform.identity(), translation: { x: 0, y: -0.6, z: 0 } } },
  ];
  const skeleton: IAutoMovieSkeleton = { id: "diver", bones: [
    ...base.skeleton!.bones, ...arm("left", 0.2), ...arm("right", -0.2),
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const ball = { kind: "sphere", radius: 0.05, material: "",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() } } as const;
  return {
    ...base, skeleton, parents: new Map(skeleton.bones.map((b) => [b.bone, b.parent])),
    resolve: (pose) => K.indexResolvedBones(resolve(pose)),
    geometry: { ...base.geometry!, segments: [...base.geometry!.segments,
      { bone: "leftHand", shapes: [{ ...ball, id: "left" }] }, { bone: "rightHand", shapes: [{ ...ball, id: "right" }] }] },
  };
}

test("a dive meets the water with the hands at its spot, inverted, and stops under the surface in the declared time", () => {
  const surface = -10;
  const spot = { x: 1, y: surface, z: 4 };
  const end = { type: "world", transform: { position: spot, rotation: Q.identity() } } as const;
  const launch: IAutoMovieMotionHumanFlightCourse = { type: "course", start: "support", end, apex: 0.6 };
  const stop = 0.8;
  function dive(water: number): IHumanAction.Part[] {
    return [
      { type: "flight", props: { start: "start", end: "entry", launch, land: end, landing: "hands",
        arrival: { held: 0.2, shape: { pitch: 180, joints: { leftUpperArm: [180, 0, 0], rightUpperArm: [180, 0, 0] } } } } },
      { type: "immersed", props: { start: "entry", end: "end", water: { surface: water }, stop: true } },
    ];
  }
  const input = { entry, rig: diver(), joints: [], center: { x: 0, y: 1, z: 0 }, settleSeconds: stop };
  assert.ok(!prepareAerialClock({ ...input, parts: dive(surface - 1) }).success);
  assert.ok(!prepareAerialClock({ ...input, parts: dive(surface), settleSeconds: undefined }).success);
  const clock = prepareAerialClock({ ...input, parts: dive(surface) });
  assert.ok(clock.success, clock.success ? undefined : JSON.stringify(clock.errors));
  const { seconds, impact, exit } = clock.value;
  const track = prepareAerialTrack(clock.value, diver(), action(dive(surface), { start: 0, entry: seconds, end: seconds + stop }), []);
  assert.ok(track.success, track.success ? undefined : JSON.stringify(track.errors));
  const { at, contacts, airborne } = track.value;
  assert.deepEqual(contacts, []);
  assert.deepEqual(airborne, [{ start: 0, end: seconds + stop }]);
  // The two balls touch the water together, half of the hands' breadth to either side of the spot.
  const before = at(seconds, true), after = at(seconds, false);
  for (const { root, joints } of [before, after]) {
    const bones = diver().resolve!({ skeleton: "diver", root: null, joints: [...joints] });
    const [left, right] = (["leftHand", "rightHand"] as const).map((bone) =>
      Rigid.preparePoint(root)(bones[Index[bone]]!.worldPosition));
    assert.ok(nclose(left!.y, surface + 0.05, 1e-4) && nclose(right!.y, surface + 0.05, 1e-4));
    assert.ok(nclose((left!.x + right!.x) / 2, spot.x, 1e-4) && nclose((left!.z + right!.z) / 2, spot.z, 1e-4));
  }
  assert.ok(Q.angle(before.root.rotation, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180)) < 1e-2);
  assert.ok(vclose(after.velocity!, impact, tolerance));
  // The shape is held from the line-up to the stop.
  for (const time of [seconds - 0.2, seconds, seconds + stop])
    assert.ok(nclose(at(time, true).joints.find(({ bone }) => bone === "leftUpperArm")!.flexion!, 180, 1e-9));
  const still = at(seconds + stop, true);
  assert.ok(vclose(still.velocity!, { x: 0, y: 0, z: 0 }, 1e-9));
  assert.ok(vclose(still.root.position, exit.position, 1e-9));
  assert.ok(nclose(after.root.position.y - still.root.position.y, (-impact.y * stop) / 2, 1e-9));
});

test("a body-landing sagittal quarter-turn dive times exterior contact and decelerates under ground friction", () => {
  const velocity = { x: 1.2, y: 1.36, z: 0 };
  const parts: IHumanAction.Part[] = [
    { type: "flightTakeoff", props: { start: "start", time: "flight", feet: "both", launch: velocity, stroke: { preferred: 70, maximum: 130 }, arms: false } },
    { type: "flight", props: { start: "flight", end: "touchdown", launch: velocity, landing: "body",
      turns: { axis: "sagittal", somersaults: -0.25 }, shape: { trunk: { pitch: 0 } } } },
    { type: "glide", props: { on: { type: "body", part: "rightSide", approach: "flight",
      start: "touchdown", end: "end", friction: 0.55 } } },
  ];
  assert.ok(!prepareAerialClock({ entry, parts, pushSeconds: 0.15 }).success);
  let reads = 0;
  const rig: IRig = keeper(() => ++reads);
  const clock = prepareAerialClock({
    entry, parts, pushSeconds: 0.15, settleSeconds: 0.62, rig, center: { x: 0, y: 1, z: 0 },
  });
  assert.ok(clock.success, clock.success ? undefined : JSON.stringify(clock.errors));
  assert.ok(clock.value.slide);
  assert.ok(clock.value.seconds > 0.45 && clock.value.seconds < 0.7);
  reads = 0;
  const times = { start: 0, flight: 0.15, touchdown: 0.15 + clock.value.seconds, end: 0.15 + clock.value.seconds + 0.62 };
  const track = prepareAerialTrack(clock.value, rig, action(parts, times), []);
  assert.ok(track.success, track.success ? undefined : JSON.stringify(track.errors));
  const { at, contacts } = track.value;
  assert.ok(contacts.some((c) => c.kind === "lie" && c.start === times.touchdown));
  const atTouch = at(times.touchdown, false);
  const atEnd = at(times.end, true);
  // Touchdown hips sit one body radius (0.2 m) above ground; slide continues horizontally along +X and stops.
  assert.ok(nclose(atTouch.root.position.y, 0.2, 1e-6));
  assert.ok(atTouch.root.position.x - entry.position.x > 0.5);
  assert.ok(atEnd.root.position.x > atTouch.root.position.x + 0.1);
  assert.ok(nclose(atEnd.velocity!.x, 0, 1e-9));
  const preparedReads = reads;
  for (let i = 60; i >= 0; --i) assert.ok(Number.isFinite(at(times.end * i / 60, false).root.position.x));
  assert.equal(reads, preparedReads);
});

test("a tuck with a lifted foot keeps the mass centre on its parabola and joins its push and its landing", () => {
  const launch: IAutoMovieMotionHumanFlightCourse = { type: "course", start: "support", duration: 0.6 };
  const parts: IHumanAction.Part[] = [
    { type: "flightTakeoff", props: { start: "start", time: "up", launch, feet: "both", depth: 90, arms: false } },
    { type: "flight", props: { start: "up", end: "touch", launch, landing: "feet", lift: 0.1,
      shape: { both: { hip: 90, knee: 90 } } } },
    { type: "flightLand", props: { time: "touch", end: "end" } },
  ];
  // Thighs of a mass of their own, so that a tuck moves the mass centre.
  const base = keeper();
  const trunk = base.segments!.segments[0]!;
  const rig: IRig = { ...base, segments: { ...base.segments!, segments: [
    { ...trunk, mass: 55 },
    ...(["leftUpperLeg", "rightUpperLeg"] as const).map((bone) => ({ ...trunk, bone, mass: 10,
      centerOfMass: { x: 0, y: -0.2, z: 0 }, inertia: { x: 0.2, y: 0.05, z: 0.2 } })),
  ] } };
  const clock = prepareAerialClock({ entry, parts });
  assert.ok(clock.success, clock.success ? undefined : JSON.stringify(clock.errors));
  const times = { start: 0, up: 0.5, touch: 1.1, end: 1.6 };
  const track = prepareAerialTrack(clock.value, rig, action(parts, times), []);
  assert.ok(track.success, track.success ? undefined : JSON.stringify(track.errors));
  const { at } = track.value;
  const centre = (time: number, left: boolean) => {
    const { root, joints } = at(time, left);
    const bones = rig.resolve!({ skeleton: "jumper", root: null, joints: [...joints] });
    let y = 0;
    for (const { bone, mass, centerOfMass } of rig.segments!.segments)
      y += mass / 75 * Rigid.preparePoint(root)(Rigid.preparePoint(
        Rigid.bone(bones[Index[bone as IAutoMovieBone["bone"]]]!))(centerOfMass)).y;
    return y;
  };
  // A body released at height h rises g T^2 / 8 above it by the middle of the flight.
  assert.ok(nclose(centre(0.8, false) - centre(0.5, false), Gravity.STANDARD * 0.6 ** 2 / 8, 1e-9));
  assert.ok(nclose(centre(1.1, true), centre(0.5, false), 1e-9));
  for (const time of [times.up, times.touch]) {
    const before = at(time, true), after = at(time, false);
    assert.ok(vclose(before.root.position, after.root.position, 1e-9));
    assert.ok(vclose(before.velocity!, after.velocity!, 1e-9));
    assert.ok(vclose(before.angularVelocity, after.angularVelocity, 1e-9));
    assert.ok(vclose(before.limbs.leftLeg!.point, after.limbs.leftLeg!.point, 1e-9));
  }
  assert.equal(at(0.8, false).limbs.leftLeg!.reach, "along");
});

test("prepareAerialTurn converges on a coupled pitch and half-turn arrival and reads no instant twice", () => {
  const seen = new Set<number>();
  let historyCalls = 0;
  const inertia = { xx: 12, yy: 2.5, zz: 13, xy: 0.4, xz: -0.3, yz: 0.5 };
  const solve = (rhs: { x: number; y: number; z: number }) => {
    // Symmetric positive definite inverse via diagonal-dominant approximation for unit test
    const det = inertia.xx * inertia.yy * inertia.zz;
    assert.ok(det > 0);
    return { x: rhs.x / inertia.xx, y: rhs.y / inertia.yy, z: rhs.z / inertia.zz };
  };
  const history = (time: number) => {
    ++historyCalls;
    seen.add(time);
    return { centre: { x: 0, y: 0.9, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, relative: { x: 0, y: 0, z: 0 }, solve };
  };
  const arrival = Q.multiply(
    Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(160),
    Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
  );
  const turn = prepareAerialTurn(history, { arrival }, Q.identity(), [0, 0.5]);
  assert.ok(turn !== null);
  const end = turn.at(0.5);
  assert.ok(Q.angle(end.rotation, arrival) <= 0.1 * Q.DEG2RAD);
  assert.equal(historyCalls, seen.size);
});
