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
  IAutoMovieMotionHumanBase as Base,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { prepareHumanTracks } from "../human-action/prepareHumanTracks";
import { prepareHanging } from "../human-hanging/prepareHanging";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { barExit } from "./barExit";
import { barArc } from "./barArc";
import { prepareBar } from "./prepareBar";

type Support = Extract<IHumanAction.Part, { type: "support" }>;

const root: Frame = { position: { x: 1, y: 0, z: 2 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
const bar: Frame = { ...root, position: { ...root.position, y: 2.09375 } };
// Roundoff in metre-scale FK through a straight two-link singularity.
const rounding: number = 1e-7;

function rig(lockUpper = false): IRig {
  function link(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number): IAutoMovieBone {
    const constraint = lockUpper && bone.endsWith("UpperArm")
      ? { flexion: null, abduction: { min: 90, max: 90 }, twist: null } : null;
    return { bone, parent, constraint, rest: { ...Transform.identity(), translation: { x, y, z: 0 } } };
  }
  // Each clavicle rises from -15 to +15 degrees. The shoulder moves
  // vertically by 1/16 m between these keys, with unchanged lateral reach.
  const run: number = (2 + Math.sqrt(3)) / 32;
  const skeleton: IAutoMovieSkeleton = { id: "athlete", bones: [
    link("hips", null, 0, 1),
    ...(["left", "right"] as const).flatMap((side) => {
      const sign: number = side === "left" ? 1 : -1;
      return [
        link(`${side}Shoulder`, "hips", sign * (0.25 - run), 0.53125),
        link(`${side}UpperArm`, `${side}Shoulder`, sign * run, -0.03125),
        link(`${side}LowerArm`, `${side}UpperArm`, sign * 0.25, 0),
        link(`${side}Hand`, `${side}LowerArm`, sign * 0.25, 0),
        link(`${side}UpperLeg`, "hips", sign * 0.125, 0),
        link(`${side}LowerLeg`, `${side}UpperLeg`, 0, -0.375),
        link(`${side}Foot`, `${side}LowerLeg`, 0, -0.5),
      ];
    }),
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const down = { x: 0, y: 0, z: 1, w: 0 };
  const sole: Frame = { position: { x: 0, y: -0.125, z: 0 }, rotation: down };
  return {
    human: true, skeleton, parents: new Map(skeleton.bones.map((b) => [b.bone, b.parent])),
    sites: new Map<string, { bone: IAutoMovieBone["bone"]; frame: Frame }>([
      ["soleLeft", { bone: "leftFoot", frame: sole }], ["soleRight", { bone: "rightFoot", frame: sole }],
      ["gripLeft", { bone: "leftHand", frame: { position: { x: 0.0625, y: 0, z: 0 }, rotation: down } }],
      ["gripRight", { bone: "rightHand", frame: { position: { x: -0.0625, y: 0, z: 0 }, rotation: down } }],
    ]),
    resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  };
}

function exercise(exit: boolean, underhand = false, elevation = 30, half = 0.25) {
  const contacts: Base.ISupportContact<string>[] = [];
  for (const side of ["left", "right"] as const) {
    const sign: number = side === "left" ? 1 : -1;
    const turn: number = underhand ? 0.5 : -0.5;
    contacts.push({
      effector: { type: "hand", side }, kind: "grip", start: "grip", end: exit ? "landed" : undefined,
      target: { type: "offset", of: { type: "site", entity: "rack", site: "rail" },
        transform: { position: { x: sign * half, y: 0, z: 0 },
          rotation: { x: turn, y: sign * turn, z: sign * 0.5, w: 0.5 } } },
    }, { effector: { type: "foot", side }, end: "grip" });
    if (exit) contacts.push({ effector: { type: "foot", side }, start: "landed" });
  }
  function key(time: string, shoulder: number, elbow: number): Base.ISupportKey<string> {
    return { time, stop: true, posture: { joints: {
      leftShoulder: { abduction: shoulder }, rightShoulder: { abduction: shoulder },
      leftUpperArm: { abduction: 180 }, rightUpperArm: { abduction: 180 },
      leftLowerArm: { flexion: elbow }, rightLowerArm: { flexion: elbow },
    } } };
  }
  const end: number = exit ? 8 : 6;
  const keys = [key("grip", elevation, 0), key("hang", 0, 0), key("top", 0, 60), key("bottom", 0, 0)];
  if (exit) keys.push(key("landed", elevation, 0), { time: "stood", posture: "entered" });
  const part: Support = { type: "support", props: { contacts, balance: "free", keys,
    ends: exit ? "standing" : "hanging" } };
  const action: IHumanAction = { parts: [part], row: {
    performer: "a", action: "pull", program: "gym", occurrence: { root: "pull", path: [], iterations: [] },
    role: null, overlay: null, entry: 2, interval: { start: 2, end }, entryBase: "standing",
    exitBase: exit ? "standing" : "hanging", defaults: [], variations: [], requested: undefined,
    events: [], decisive: null, instants: Object.entries({ start: 2, grip: 3, hang: 4, top: 5, bottom: 6,
      ...(exit ? { landed: 7, stood: 8 } : {}), end }).map(([name, filmSecond]) => ({ name, filmSecond })),
  } };
  return { action, part, contacts };
}

function station(id: string, site?: string): Frame | undefined {
  return id === "rack" && site === "rail" ? bar : undefined;
}

test("a changing elbow radius or moving transfer cannot use a stopped circular pull", () => {
  const pivot = { x: 0, y: 0, z: 0 };
  const a = { second: 0, stop: true, position: { ...pivot, y: 1 }, pivot };
  const b = { second: 1, stop: true, position: { ...pivot, z: 1 }, pivot };
  assert.equal(barArc(a, { ...b, position: { ...pivot, z: 1.01 } }), undefined);
  assert.equal(barArc(a, { ...b, stop: false }), undefined);
  assert.equal(barArc(a, { ...b, pivot: { ...pivot, x: 1 } }), undefined);
  const arc = barArc(a, b)!;
  assert.ok(vclose(arc(0.5).position, { ...pivot, y: Math.SQRT1_2, z: Math.SQRT1_2 }, rounding));
});

for (const underhand of [false, true]) {
  test(`a ${underhand ? "supinated" : "pronated"} pull keeps both displayed grip centres and palm directions`, () => {
    const body = rig();
    const { action, contacts } = exercise(false, underhand);
    const subject: Reader.ISubject = {
      id: "a", root, motion: null, placement: null, frames: [], clinical: null,
      bones: body.resolve!({ skeleton: "athlete", root: null, joints: [] }),
      polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
      surfaces: [], bindings: [],
    };
    const result = prepareHumanTracks(subject, body, [action], undefined, station);
    assert.ok(result.success);
    for (const t of [4, 5]) {
      const before: ITravelPose = result.value.at(t, true).route!;
      const after: ITravelPose = result.value.at(t, false).route!;
      assert.deepEqual(before.root.position, after.root.position);
      assert.deepEqual(before.velocity, after.velocity);
      assert.ok(nclose(before.root.position.y, t === 4 ? 0.03125 : 0.15625, rounding));
    }
    const clock = barExit(action, body, root, [], station);
    assert.ok(clock.success);
    // The 1.5 m shoulder, two 0.25 m arm links and 1/16 m socket
    // leave the feet 1/32 m above ground at full extension.
    assert.ok(nclose(clock.value.position.y, 0.03125, rounding));
    for (const t of [6, 4.5, 3, 5, 4, 5.5, 4.5]) {
      const sample = result.value.at(t, false);
      assert.deepEqual(sample.errors, []);
      assert.ok(sample.bones && sample.route);
      if (t === 4.5 || t === 5.5) {
        // At half phase the elbow has turned 30 degrees about the fixed wrist.
        assert.ok(nclose(sample.route.root.position.y, 0.03125 + 0.25 * (1 - Math.sqrt(3) / 2), rounding));
        assert.ok(nclose(Math.abs(sample.route.velocity!.y), Math.PI / 16, rounding));
      }
      const world = Rigid.prepareCompose(sample.route.root);
      for (const name of ["gripLeft", "gripRight"]) {
        const hand = world(rigSite(body, sample.bones, name)!);
        assert.ok(vclose(hand.position, { ...bar.position, x: name === "gripLeft" ? 0.75 : 1.25 }, rounding));
        const normal = Q.rotateVector(hand.rotation, { x: 0, y: 1, z: 0 });
        assert.ok(vclose(normal, { x: 0, y: 0, z: underhand ? 1 : -1 }, rounding));
      }
      if (t === 5) assert.ok(nclose(sample.route.root.position.y, 0.15625, rounding));
    }
    const exit = result.value.at(6, false);
    assert.ok(exit.route && exit.motion && vclose(exit.route.root.position, clock.value.position, rounding));
    const next: Support = { type: "support", props: {
      balance: "free", ends: "hanging", contacts: contacts.filter((c) => c.kind === "grip")
        .map(({ effector, target, kind }) => ({ effector, target, kind })),
    } };
    const hold: IHumanAction = { parts: [next], row: { ...action.row, action: "hold", entryBase: "hanging",
      entry: 6, interval: { start: 6, end: 7 }, instants: [{ name: "start", filmSecond: 6 }, { name: "end", filmSecond: 7 }],
    } };
    const resumed = prepareHanging(hold, next, body, exit.route.root, exit.motion.pose.joints, result.value.contacts, station);
    assert.ok(resumed.success);
    assert.equal(resumed.value.contacts.length, 2);
    assert.ok(resumed.value.contacts.every((c) => c.counterpart === "rack" && c.support.kind === "prop" &&
      c.support.point === "rail" && c.support.carries === false));
  });
}

test("the floor takes both soles at release and a cut publishes no future landing", () => {
  const body = rig();
  const { action, part } = exercise(true);
  let reads: number = 0;
  const result = prepareBar(action, part, body, root, [], [], (id, site) => {
    ++reads;
    return station(id, site);
  });
  assert.ok(result.success);
  const { at, contacts, footfalls } = result.value;
  assert.deepEqual(contacts.filter((c) => c.kind === "plant").map((c) => [c.start, c.end]),
    [[2, 3], [2, 3], [7, 8], [7, 8]]);
  assert.deepEqual(footfalls.map((f) => [f.foot, f.filmSecond]), [["leftFoot", 7], ["rightFoot", 7]]);
  assert.ok(footfalls.every((f) => nclose(f.point.y, 0, rounding)));
  assert.ok(at(7, true).limbs.leftArm?.planted && !at(7, false).limbs.leftArm);
  assert.ok(vclose(at(8, false).root.position, root.position, rounding));
  const cut = prepareBar({ ...action, row: { ...action.row, interval: { start: 2, end: 4.5 } } },
    part, body, root, [], [], station);
  assert.ok(cut.success && !cut.value.footfalls.length && cut.value.contacts.every((c) => c.end <= 4.5));
  assert.ok(vclose(cut.value.at(4.5, true).root.position, at(4.5, true).root.position, rounding));
  assert.equal(reads, 1);
});

test("refuse absent, coincident or unreachable grips and out-of-range shoulder elevation", () => {
  const body = rig();
  for (const [elevation, half, kind] of [[30, 0, "support"], [0, 0.25, "reach"], [31, 0.25, "range"]] as const) {
    const { action, part } = exercise(false, false, elevation, half);
    const result = prepareBar(action, part, body, root, [], [], station);
    assert.ok(!result.success && result.errors.some((e) => e.kind === kind));
  }
  const { action, part } = exercise(false);
  const missing = prepareBar(action, part, body, root, [], []);
  assert.ok(!missing.success && missing.errors[0]?.kind === "reference");
  const low = prepareBar(action, part, body, root, [], [], () => ({ ...bar, position: { ...bar.position, y: 2 } }));
  assert.ok(!low.success && low.errors.some((e) => e.kind === "support"));
});
test("a mount publishes the authored load on each grip and refuses a partial split", () => {
  const { action, part, contacts } = exercise(false);
  const hands = contacts.filter((c) => c.kind === "grip");
  hands[0]!.load = { share: 0.25 };
  assert.ok(!prepareBar(action, part, rig(), root, [], [], station).success);
  hands[1]!.load = { share: 0.75 };
  const result = prepareBar(action, part, rig(), root, [], [], station);
  assert.ok(result.success);
  const grips = result.value.contacts.filter((c) => c.kind === "grip");
  assert.equal(grips.find((c) => c.part === "leftHand")?.load, 0.25);
  assert.equal(grips.find((c) => c.part === "rightHand")?.load, 0.75);
});
for (const side of ["left", "right"] as const) {
  test(`the ${side} forearm takes roll without moving the wrist or suppressing its limits`, () => {
    // Fix the upper arm in the T pose. Otherwise an elbow swivel can
    // deliver the same hand frame without the requested forearm roll.
    const body = rig(true);
    const free = prepareLimbFit(rig(), `${side}Arm`)!;
    const solve = prepareLimbFit(body, `${side}Arm`)!;
    const pose = { skeleton: "athlete", root: null, joints: [
      { bone: `${side}LowerArm` as const, flexion: 30, abduction: null, twist: 45 },
    ] };
    const world = Rigid.prepareCompose(root);
    const entered = body.resolve!(pose);
    const elbow = world(rigSite(body, entered, `${side}LowerArm`)!);
    for (const twist of [-60, 60, 120]) for (const flexion of [60, 90, 110]) {
      const target = body.resolve!({ ...pose, joints: [
        { bone: `${side}LowerArm`, flexion, abduction: null, twist },
        { bone: `${side}Hand`, flexion: 15, abduction: -10, twist: null },
      ] });
      const hand = world(rigSite(body, target, `${side}Hand`)!);
      const result = solve(root, pose, entered, {
        point: hand.position, rotation: hand.rotation, bend: elbow.position, reach: "exact",
      }, "roll");
      assert.ok(result.value);
      if (twist === 120 && flexion === 60) {
        const alternate = free(root, pose, entered, {
          point: hand.position, rotation: hand.rotation, bend: elbow.position, reach: "exact",
        }, "roll");
        assert.ok(alternate.success);
        const { observation } = alternate.value;
        assert.ok(observation.swivel !== 0 && Math.abs(observation.twist!) <= 90);
        assert.equal(observation.limits.length, 0);
        assert.ok(observation.positionErrorMetres <= rounding);
        assert.ok(observation.orientationErrorDegrees! <= rounding);
      }
      assert.equal(result.success, twist !== 120);
      const observed = result.value.observation;
      assert.ok(nclose(observed.twist!, twist, rounding));
      assert.ok(observed.positionErrorMetres <= rounding);
      assert.ok(observed.orientationErrorDegrees! <= rounding);
      if (twist === 120)
        assert.ok(observed.limits.some((l) => l.joint === `${side}LowerArm` && l.axis === "twist"));
      assert.ok(!observed.limits.some((l) => l.joint === `${side}Hand`));
    }
  });
}
