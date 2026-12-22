import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations as FilmTolerance,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalShape,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { prepareHandContacts } from "../human-hand/prepareHandContacts";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";
import { bindPowerDigits } from "./bindPowerDigits";
import { curlPowerDigit } from "./curlPowerDigit";
import { powerGrip } from "./powerGrip";

type Side = Motion.IPowerGripRequest["side"];
const origin = { x: 0, y: 0, z: 0 };
test("a basal joint can open out of a neutral overlap before closing on the surface", () => {
  const rig = hand("right");
  const skeleton = { ...rig.skeleton!, bones: rig.skeleton!.bones.map((bone) =>
    bone.bone === "rightThumbMetacarpal" ? { ...bone, constraint: null } : bone) };
  const bound = bindPowerDigits(skeleton, rig.geometry!.segments, "right");
  assert.ok(bound.success);
  const centre = { x: -0.3, y: 0, z: 0.1 };
  const fit = curlPowerDigit(skeleton.id, bound.value.get("Thumb")!,
    { position: origin, rotation: Q.identity() }, (a, b) => {
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      const u = Math.min(1, Math.max(0, ((centre.x - a.x) * dx + (centre.y - a.y) * dy +
        (centre.z - a.z) * dz) / (dx * dx + dy * dy + dz * dz)));
      return Math.hypot(a.x + u * dx - centre.x, a.y + u * dy - centre.y, a.z + u * dz - centre.z) - 0.01;
    }, 1);
  assert.ok(fit && fit.gap >= 0 && fit.gap <= 0.24 * 0.01 * Q.DEG2RAD);
});
test("opposing thumbs retain their basal extension and measure even an embedded root", () => {
  for (const side of ["left", "right"] as const) {
    const rig = hand(side);
    const skeleton = { ...rig.skeleton!, bones: rig.skeleton!.bones.map((bone) =>
      bone.bone === `${side}ThumbMetacarpal` ? { ...bone, constraint: null } : bone) };
    const bound = bindPowerDigits(skeleton, rig.geometry!.segments, side);
    assert.ok(bound.success);
    let reads = 0;
    const fit = curlPowerDigit(skeleton.id, bound.value.get("Thumb")!,
      { position: origin, rotation: Q.identity() }, () => { ++reads; return 0; }, 1, true);
    assert.ok(fit);
    assert.ok(fit.joints[0]!.flexion < 0 && fit.joints[0]!.abduction > 0);
    assert.equal(fit.gap, -0.01);
    assert.equal(reads, 2 + 1 + 3);
    reads = 0;
    const clasp = curlPowerDigit(skeleton.id, bound.value.get("Thumb")!,
      { position: origin, rotation: Q.identity() }, () => { ++reads; return 0; }, 1, "clasp");
    assert.ok(clasp);
    const basal = clasp.joints[0]!;
    assert.ok(basal.flexion > 0 && basal.abduction > 0 && basal.twist < 0);
    assert.equal(clasp.gap, -0.01);
    assert.equal(reads, 2 + 1 + 3);
  }
});
const forward = { x: 0, y: 0, z: 1 };
const request: Motion.IPowerGripRequest = {
  subject: "hand", side: "right", centre: origin, radius: 0.02,
  approach: { x: 0, y: -1, z: 0 }, axis: forward, width: 0.1, step: 1,
};

// A planar hinge fixture. The index starts above the sphere. The other
// four chains are separated from it along the axis of rotation.
function hand(side: Side): IRig {
  const sign = side === "left" ? 1 : -1;
  const wrist: Bone = `${side}Hand`;
  const bones: IAutoMovieBone[] = [{
    bone: wrist, parent: null, constraint: null,
    rest: Transform.of({ x: 2, y: 1, z: 3 }, Q.prepareAxisAngle(forward)(90)),
  }];
  const segments: Array<{ bone: Bone; shapes: IAutoMoviePhysicalShape[] }> = [];
  const fingers: readonly (readonly Bone[])[] = [
    [`${side}ThumbMetacarpal`, `${side}ThumbProximal`, `${side}ThumbDistal`],
    [`${side}IndexProximal`, `${side}IndexIntermediate`, `${side}IndexDistal`],
    [`${side}MiddleProximal`, `${side}MiddleIntermediate`, `${side}MiddleDistal`],
    [`${side}RingProximal`, `${side}RingIntermediate`, `${side}RingDistal`],
    [`${side}LittleProximal`, `${side}LittleIntermediate`, `${side}LittleDistal`],
  ];
  for (const [row, finger] of fingers.entries()) for (const [i, bone] of finger.entries()) {
    const offset = i ? { x: sign * 0.08, y: 0, z: 0 } : { x: sign * 0.1, y: 0, z: (1 - row) * 0.1 };
    bones.push({
      bone, parent: i ? finger[i - 1]! : wrist, rest: Transform.of(offset, Q.identity()),
      constraint: { flexion: { min: 0, max: [145, 5, 10][i]! }, abduction: null, twist: null },
    });
    segments.push({ bone, shapes: [{
      id: "phalanx", material: "skin", kind: "capsule", radius: 0.01, halfLength: 0.04,
      transform: { position: { x: sign * 0.04, y: 0, z: 0 }, rotation: Q.prepareAxisAngle(forward)(-sign * 90) },
    }] });
  }
  const skeleton: IAutoMovieSkeleton = { id: "hinges", bones };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  return {
    human: true, skeleton, resolve: (pose) => K.indexResolvedBones(resolve(pose)),
    parents: new Map(bones.map(({ bone, parent }) => [bone, parent])),
    geometry: { segments, joints: [] },
    sites: new Map([[side === "left" ? "palmLeft" : "palmRight", { bone: wrist, frame: {
      position: { x: sign * 0.1, y: -0.01, z: 0 },
      rotation: { x: Math.SQRT1_2, y: 0, z: sign * Math.SQRT1_2, w: 0 },
    } }]]),
  };
}

function retain(rig: IRig): Reader {
  return preparePerformanceReader({
    actions: [], events: [], cues: [], contacts: [], interactions: [], simulations: [], custody: [],
  }, { start: 0, end: 1 }, () => {
    throw new Error("An isolated grip must not sample playback.");
  }, undefined, undefined, undefined, new Map([[request.subject, rig]]));
}

// The reference observation compares metres at 1e-9 and joint degrees at 0.01.
for (const side of ["left", "right"] as const)
  test(`${side} palm preserves the thumb axis and retracts by half the increase in opening`, () => {
    const reader = retain(hand(side));
    const near = powerGrip(reader, { ...request, side });
    const wide = powerGrip(reader, { ...request, side, width: 0.12 });
    assert.ok(near.success && wide.success);
    const x = side === "left" ? -0.1 : 0.1;
    assert.ok(vclose(near.value.wrist.position, { x, y: 0.06, z: 0 }, 1e-9));
    assert.ok(vclose(wide.value.wrist.position, { x, y: 0.07, z: 0 }, 1e-9));
    assert.ok(vclose(Transform.axis(near.value.wrist, "z"), forward, 1e-9));
    assert.ok(nclose(near.value.standOff, 0.03, 1e-9) && nclose(wide.value.standOff, 0.04, 1e-9));
    // At 60 degrees the perpendicular distance to the proximal core is
    // 0.06 cos(60) = 0.03 m, the sum of radii. Its foot lies inside 0.08 m.
    const index = near.value.digits[1]!;
    assert.equal(index.digit, "Index");
    assert.ok(nclose(index.joints[0]!.flexion, 60, 0.01));
    assert.ok(wide.value.digits[1]!.joints[0]!.flexion > 60);
    for (const fit of [near.value, wide.value]) {
      assert.deepEqual(fit.digits.map(({ digit }) => digit), ["Thumb", "Index", "Middle", "Ring", "Little"]);
      for (const digit of fit.digits) {
        assert.ok(nclose(digit.gap, digit.measuredGap, 1e-9));
        if (digit.digit === "Index")
          assert.ok(digit.measuredGap >= 0 && digit.measuredGap <= 0.1 * Math.PI / 180 * 0.01, JSON.stringify(digit));
        else {
          assert.ok(digit.measuredGap > 0);
          for (const [i, joint] of digit.joints.entries()) {
            assert.ok(nclose(joint.maximum, [145, 5, 10][i]!, 0.01));
            assert.ok(nclose(joint.flexion, joint.maximum, 0.01));
          }
        }
      }
    }
  });

test("a subnormal scan step cannot skip a contact between two clear poses", () => {
  const result = powerGrip(retain(hand("right")), { ...request, step: Number.MIN_VALUE });
  assert.ok(result.success);
  assert.ok(nclose(result.value.digits[1]!.joints[0]!.flexion, 60, 0.01));
});

test("a closing hand measures a rigid target once and replays the aperture, hold and release in either order", () => {
  const rig = hand("right");
  const pose = { skeleton: rig.skeleton!.id, root: null, joints: [] };
  const bones = rig.resolve!(pose);
  const wrist = { position: { ...origin, x: 0.1, y: 0.06 }, rotation: Q.identity() };
  const root = Rigid.prepareParent(Rigid.bone(bones.find((b) => b?.bone === "rightHand")!))(wrist);
  const actor: Reader.ISubject = {
    id: "a", root, motion: { pose, expression: null }, bones, placement: null, frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [],
  };
  const interval = { start: 0, end: 3 };
  const row: Reader.IAction = {
    performer: "a", action: "grasp", program: "grasp", occurrence: { root: "grasp", path: [], iterations: [] },
    role: null, overlay: null, entry: 0, interval, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, decisive: null, events: [],
    instants: ["start", "touch", "release", "end"].map((name, filmSecond) => ({ name, filmSecond })),
  };
  function bind(peak?: number, aperture = 10, radius = 0.02) {
    const command: Reader.IAction = peak === undefined ? row : { ...row, defaults: [{
      key: "grip.preshapePeak", unit: "", value: peak, source: { type: "cited", citation: "Synthetic timing" },
      overridden: true,
    }] };
    const action: IHumanAction = { row: command, parts: [{ type: "handClose",
      approach: { start: "start", joints: { rightIndexProximal: [aperture, 0, 0] } },
      props: { side: "right", target: { type: "site", entity: "ball", site: "centre" },
        start: "touch", end: "release" },
    }] };
    const frame = { position: origin, rotation: Q.identity() };
    return prepareHandContacts({ timing: {
      interval, humans: [action], performers: ["a"], actions: [command], tracks: [], calls: [], cues: [], events: [], interactions: [],
    } }, {
      actors: new Set(["a"]), rigs: new Map([["a", rig]]), terminal: 3, base: () => actor,
      declarations: new Map(), driven: new Map(), props: {
        declarations: [], sites: new Map(), participants: new Map([["ball", {
          subject: "ball", frame, fixed: true, points: { centre: { point: origin, normal: forward } },
          get shapes(): readonly IAutoMoviePhysicalShape[] {
            ++reads;
            return [{ id: "surface", material: "", kind: "sphere", radius, transform: frame }];
          },
        }]]),
      },
    });
  }
  let reads = 0;
  const plan = bind();
  assert.ok(plan.success, plan.success ? undefined : JSON.stringify(plan.errors));
  assert.equal(reads, 1);
  assert.deepEqual(plan.value.contacts.map(({ start, end }) => [start, end]), [[1, 2]]);
  const apply = plan.value.apply!;
  function angle(filmSecond: number, sample = apply): number {
    const result = sample({ filmSecond }, actor);
    assert.ok(result.success);
    return result.value.motion!.pose.joints.find((joint) => joint.bone === "rightIndexProximal")!.flexion!;
  }
  assert.equal(angle(3), 0);
  assert.equal(angle(0.65), 10);
  // The closing digit stops clear of the surface with less than film shows between them.
  // At an angle the core passes the centre at 0.06 cos(angle), and the radii sum up to 0.03 m.
  const between = 0.06 * Math.cos(angle(1) * Q.DEG2RAD) - 0.03;
  assert.ok(between >= 0 && between < FilmTolerance.FILM_REFINEMENT, `${between}`);
  assert.equal(angle(0), 0);
  const held = angle(1);
  for (let i = 96; i >= 0; --i) assert.equal(angle(1 + i / 96), held);
  assert.equal(reads, 1);
  const changed = bind(0.4);
  assert.ok(changed.success);
  assert.equal(angle(0.4, changed.value.apply!), 10);
  assert.equal(angle(0.65), 10);
  for (const result of [bind(1), bind(undefined, 160), bind(undefined, 10, 0.08)]) {
    assert.ok(!result.success);
    assert.ok(["range", "reach"].includes(result.errors[0]!.kind));
  }
});

test("an initially penetrating capsule stays signed after an off-axis wrist placement", () => {
  const result = powerGrip(retain(hand("right")), {
    ...request, centre: { x: 2, y: 3, z: 4 }, approach: forward, axis: { x: 1, y: 0, z: 0 }, width: 0.01,
  });
  assert.ok(result.success);
  const index = result.value.digits[1]!;
  assert.ok(nclose(result.value.standOff, -0.015, 1e-9));
  assert.ok(nclose(index.gap, -0.015, 1e-9) && nclose(index.measuredGap, -0.015, 1e-9));
  assert.ok(nclose(index.joints[0]!.flexion, 0, 0.01));
});

test("an independent full-pose reading exposes a displaced capsule", () => {
  const rig = hand("right");
  const result = powerGrip(retain({ ...rig, resolve(pose) {
    const posed = rig.resolve!(pose);
    return posed.map((bone) => bone?.bone === "rightIndexProximal"
      ? { ...bone, worldPosition: { ...bone.worldPosition, z: 4 } } : bone);
  } }), request);
  assert.ok(result.success);
  const index = result.value.digits[1]!;
  assert.ok(index.measuredGap > index.gap);
});

test("missing geometry, disconnected digits and missing flexion limits are all reported", () => {
  const rig = hand("right");
  const skeleton = rig.skeleton!;
  skeleton.bones.find(({ bone }) => bone === "rightIndexDistal")!.parent = "rightHand";
  skeleton.bones.find(({ bone }) => bone === "rightRingProximal")!.constraint!.flexion = null;
  const geometry = rig.geometry!;
  const result = powerGrip(retain({ ...rig, geometry: { ...geometry, segments: geometry.segments.slice(1) } }), request);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ value }) => value),
    ["rightThumbMetacarpal", "rightIndexDistal", "rightRingProximal"]);
});

test("a missing palm and invalid independent inputs refuse before sampling", () => {
  const reader = retain({ ...hand("right"), sites: new Map() });
  const result = powerGrip(reader, { ...request, radius: 0, approach: origin, axis: origin, width: -1, step: 0 });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments[0]), ["subject", "radius", "approach", "axis", "width", "step"]);
});
