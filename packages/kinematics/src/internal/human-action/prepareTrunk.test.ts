import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { lookOrder } from "../performance/lookOrder";
import type { IHumanAction } from "./IHumanAction";
import { prepareHumanTracks } from "./prepareHumanTracks";
import { prepareGazeDwell } from "./prepareGazeDwell";

function bone(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], y: number, x = 0): IAutoMovieBone {
  return { bone, parent, rest: { ...Transform.identity(), translation: { x, y, z: 0 } }, constraint: null };
}
const skeleton: IAutoMovieSkeleton = { id: "body", bones: [
  bone("hips", null, 1), bone("spine", "hips", 0.1), bone("chest", "spine", 0.2),
  bone("neck", "chest", 0.2), bone("head", "neck", 0.1),
  bone("leftUpperLeg", "hips", -0.1, 0.1), bone("rightUpperLeg", "hips", -0.1, -0.1),
  bone("leftLowerLeg", "leftUpperLeg", -0.4), bone("rightLowerLeg", "rightUpperLeg", -0.4),
  bone("leftFoot", "leftLowerLeg", -0.4), bone("rightFoot", "rightLowerLeg", -0.4),
] };
const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
const rig: IRig = { human: true, skeleton, resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  sites: new Map(), parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])) };
const actor: Reader.ISubject = {
  id: "a", root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  motion: null, placement: null, frames: [], clinical: null,
  bones: rig.resolve!({ skeleton: skeleton.id, root: null, joints: [] }),
  polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
  surfaces: [], bindings: [],
};
function action(part: IHumanAction.Part, entry = 0): IHumanAction {
  return { parts: [part], row: {
    action: "move", performer: "a", program: "move", occurrence: { root: "move", path: [], iterations: [] },
    role: null, overlay: null, entry, interval: { start: entry, end: entry + 3 },
    entryBase: "standing", exitBase: "standing", defaults: [], variations: [], requested: undefined,
    instants: ["start", "peak", "release", "end"].map((name, i) => ({ name, filmSecond: entry + i })),
    events: [], decisive: 1,
  } };
}
const span = { start: "start", end: "end", rise: 1, fall: 1 };

test("a raised-heel crouch rolls about both toe joints and needs the measured pivots", () => {
  const part: IHumanAction.Part = { type: "trunkCrouch",
    props: { ...span, depth: { type: "knee", degrees: 120, heels: "up" }, pitch: 20 } };
  assert.ok(!prepareHumanTracks(actor, rig, [action(part)]).success);
  const footRig: IAutoMovieSkeleton = { ...skeleton, bones: [...skeleton.bones,
    ...(["left", "right"] as const).map((side) => {
      const joint = bone(`${side}Toes`, `${side}Foot`, -0.06);
      return { ...joint, rest: { ...joint.rest, translation: { x: 0, y: -0.06, z: 0.15 } } };
    })] };
  const fk = K.prepareResolvePose(footRig, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const measured: IRig = { ...rig, skeleton: footRig, resolve: (p) => K.indexResolvedBones(fk(p)),
    parents: new Map(footRig.bones.map(({ bone, parent }) => [bone, parent])) };
  const initial = measured.resolve!({ skeleton: skeleton.id, root: null, joints: [] });
  const bound = prepareHumanTracks({ ...actor, bones: initial }, measured, [action(part)]);
  assert.ok(bound.success, bound.success ? undefined : JSON.stringify(bound.errors));
  for (const t of [1, 0, 0.25, 0.75, 2.5, 3]) {
    const posed = bound.value.at(t, true);
    const world = Rigid.preparePoint(posed.route?.root ?? posed.pose?.frame ?? actor.root);
    for (const side of ["left", "right"] as const) {
      const toe = Index[`${side}Toes`], ankle = Index[`${side}Foot`];
      assert.ok(vclose(world(posed.bones![toe]!.worldPosition), initial[toe]!.worldPosition, 1e-12));
      if (t === 1) assert.ok(world(posed.bones![ankle]!.worldPosition).y > initial[ankle]!.worldPosition.y);
    }
  }
});

test("prepared gaze evaluates partner poses only during preparation and runs zero reads on arbitrary seeks", () => {
  const eyes: IAutoMovieSkeleton = { ...skeleton, bones: [...skeleton.bones,
    bone("leftEye", "head", 0.05, 0.03), bone("rightEye", "head", 0.05, -0.03)] };
  const solve = K.prepareResolvePose(eyes, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const observer: IRig = { ...rig, skeleton: eyes, parents: new Map(eyes.bones.map((b) => [b.bone, b.parent])),
    resolve: (pose) => K.indexResolvedBones(solve(pose)) };
  const reads: number[] = [];
  const final: number[] = [];
  const headDwell = prepareGazeDwell({
    start: 0, end: 3, target: { kind: "person", subject: "partner", region: "face" },
  }, "a", actor.root, [], observer, [], undefined, () => (t) => {
    reads.push(t);
    return { ...actor.root, position: { x: t, y: 1.65, z: 2 } };
  }, () => ({ root: actor.root, joints: [] }), undefined, "head");
  if (!headDwell.success) assert.fail(JSON.stringify(headDwell.errors));
  const fullDwell = prepareGazeDwell({
    start: 0, end: 3, target: { kind: "person", subject: "partner", region: "face" },
  }, "a", actor.root, [], observer, [], undefined, () => (t) => {
    reads.push(t);
    return { ...actor.root, position: { x: t, y: 1.65, z: 2 } };
  }, () => ({ root: actor.root, joints: [] }), () => (t) => {
    final.push(t);
    return { ...actor.root, position: { x: t + 0.1, y: 1.65, z: 2 } };
  }, "final");
  if (!fullDwell.success) assert.fail(JSON.stringify(fullDwell.errors));
  const prepReads = reads.length;
  const prepFinal = final.length;
  assert.ok(prepReads > 0 && prepFinal > 0);
  // Seek in arbitrary orders: ZERO partner or finalObserve reads after preparation.
  for (const t of [2, 1, 2, 0.5, 2.5, 0, 3, 1.5]) {
    const head: { readonly joints: readonly IAutoMovieJointPose[] } = headDwell.value.read(t, false);
    const complete: { readonly joints: readonly IAutoMovieJointPose[] } = fullDwell.value.read(t, false);
    assert.equal(complete.joints.length, head.joints.length + 2);
    const twist = (joints: readonly IAutoMovieJointPose[]) => joints.find((j) => j.bone === "head")!.twist!;
    assert.ok(nclose(twist(head.joints), twist(complete.joints), 1e-12));
  }
  assert.equal(reads.length, prepReads);
  assert.equal(final.length, prepFinal);
  // Full-interval verification refuses when head return leaves a 57-degree moving target outside eye ROM.
  const unreachable = prepareGazeDwell.verify(
    { start: 0, end: 3, target: { kind: "person", subject: "partner", region: "face" } },
    "a", observer,
    (t, left) => {
      const sample = fullDwell.value.read(t, left);
      return { root: actor.root, bones: observer.resolve!({ skeleton: eyes.id, root: null, joints: [...sample.joints] }) };
    },
    () => (t) => ({ ...actor.root, position: { x: t + 0.1, y: 1.65, z: 2 } }),
    fullDwell.value,
  );
  assert.ok(!unreachable.success);
  assert.equal(unreachable.errors[0]!.termination, "infeasible");
  assert.ok(unreachable.errors[0]!.witness && unreachable.errors[0]!.witness.measured! > 5);
  // Full-interval verification certifies a reachable moving target across the entire fixation window.
  const reachableTarget = (t: number) => ({ ...actor.root, position: { x: 0.3 * t, y: 1.65, z: 2 } });
  const reachableDwell = prepareGazeDwell({
    start: 0, end: 3, target: { kind: "person", subject: "partner", region: "face" },
  }, "a", actor.root, [], observer, [], undefined, () => reachableTarget,
  () => ({ root: actor.root, joints: [] }), () => reachableTarget, "final");
  assert.ok(reachableDwell.success);
  const verified = prepareGazeDwell.verify(
    { start: 0, end: 3, target: { kind: "person", subject: "partner", region: "face" } },
    "a", observer,
    (t, left) => {
      const sample = reachableDwell.value.read(t, left);
      return { root: actor.root, bones: observer.resolve!({ skeleton: eyes.id, root: null, joints: [...sample.joints] }) };
    },
    () => reachableTarget,
    reachableDwell.value,
  );
  assert.ok(verified.success, verified.success ? undefined : JSON.stringify(verified.errors));
  for (const track of ["live", "frozen"] as const) {
    const gaze = action({ type: "lookAt", props: { ...span, track,
      target: { type: "site", entity: "partner", site: "face" } } });
    const index = new Map([["a", 0], ["partner", 1]]);
    assert.deepEqual(lookOrder(index, [gaze]), { order: [1, 0], cyclic: [] });
    const other = action({ type: "lookAt", props: { ...span,
      target: { type: "site", entity: "a", site: "face" } } });
    // A performer outside of a cycle is still bound.
    const mutual = [gaze, { ...other, row: { ...other.row, performer: "partner" } }];
    assert.deepEqual(lookOrder(new Map([...index, ["third", 2]]), mutual), { order: [2], cyclic: ["a", "partner"] });
    const partnerReads: number[] = [];
    const plan = prepareHumanTracks(actor, observer, [gaze], undefined, undefined, undefined, undefined,
      (id, site) => {
        assert.deepEqual([id, site], ["partner", "face"]);
        return (t) => {
          partnerReads.push(t);
          return { position: { x: t - 1.5, y: 1.65, z: 1 }, rotation: actor.root.rotation };
        };
      });
    assert.ok(plan.success);
    const preparedCount = partnerReads.length;
    if (track === "frozen") assert.equal(preparedCount, 1);
    else assert.ok(preparedCount > 1);
    for (const t of [2, 1, 2, 0.5, 2.5, 3, 0]) {
      const posed = plan.value.at(t, false);
      if (t === 1 || t === 2) {
        const right = track === "live" && t === 2;
        for (const eye of [Index.leftEye, Index.rightEye])
          assert.equal(posed.bones![eye]!.worldRotation.y > 0, right);
      }
    }
    // Zero partner observations during playback reads regardless of seek order.
    assert.equal(partnerReads.length, preparedCount);
  }
});

test("an additive phone bow preserves the entered head and the rest of the pose", () => {
  const pose = { skeleton: skeleton.id, root: null, joints: [
    { bone: "head" as const, flexion: 4, abduction: 2, twist: -5 },
  ] };
  const owner = { ...actor, motion: { pose, expression: null }, bones: rig.resolve!(pose) };
  const add: IHumanAction.Part = { type: "add", props: { ...span,
    rise: { start: "start", end: "peak" }, fall: { start: "release", end: "end" },
    angles: { head: [18, 0, 0] } } };
  const plan = prepareHumanTracks(owner, rig, [action(add)]);
  assert.ok(plan.success);
  for (const [time, flexion] of [[1, 22], [0.5, 13], [3, 4], [2.5, 13], [1, 22]] as const) {
    const sample = plan.value.at(time, false);
    assert.deepEqual(sample.motion!.pose.joints, [{ ...pose.joints[0], flexion }]);
  }
  for (const angles of [{ head: [180, 0, 0] }, { leftEye: [1, 0, 0] }] as const) {
    const refused = prepareHumanTracks(owner, rig, [action({ type: "add", props: { ...span, angles } })]);
    assert.ok(!refused.success);
  }
});

test("seeks retain earlier joint channels when a later write covers only part of the pose", () => {
  const first = action({ type: "add", props: { ...span, fall: 0, angles: { head: [12, 0, 0] } } });
  const second = action({ type: "add", props: { ...span, angles: { chest: [5, 0, 0] } } }, 3);
  const bound = prepareHumanTracks(actor, rig, [first, second]);
  assert.ok(bound.success);
  for (const t of [4, 3, 5, 3]) {
    const joints: readonly IAutoMovieJointPose[] = bound.value.at(t, true).motion!.pose.joints;
    assert.equal(joints[0]!.bone, "head");
    assert.equal(joints[0]!.flexion, 12);
    if (t === 3) assert.equal(joints.length, 1);
    else assert.equal(joints[1]!.flexion, 5);
  }
});

test("a cut with a decay carries the speed of the interrupted action into the next one and then leaves it", () => {
  const nod = action({ type: "add", props: { ...span, angles: { head: [12, 0, 0] } } });
  const cut: IHumanAction = { ...nod, row: { ...nod.row, interval: { start: 0, end: 0.5 } } };
  const next = action({ type: "add", props: { ...span, angles: { chest: [5, 0, 0] } } }, 0.5);
  const plain = prepareHumanTracks(actor, rig, [cut, next]);
  const carried = prepareHumanTracks(actor, rig, [{ ...cut, carry: { seconds: 0.4, keep: [] } }, next]);
  assert.ok(plain.success && carried.success);
  const head = (plan: typeof plain.value, t: number, left = false): number =>
    plan.at(t, left).motion!.pose.joints.find((joint) => joint.bone === "head")!.flexion!;
  const h = 1e-4;
  const rate = (plan: typeof plain.value) => [
    (head(plan, 0.5, true) - head(plan, 0.5 - h)) / h, (head(plan, 0.5 + h) - head(plan, 0.5)) / h] as const;
  // The rise of 12 degrees in a second is fastest halfway: 12 * 15 / 8.
  const [before, after] = rate(carried.value);
  assert.ok(nclose(before, 22.5, 0.05));
  assert.ok(nclose(after, before, 0.05));
  assert.ok(nclose(rate(plain.value)[1], 0, 1e-9));
  assert.ok(nclose(head(carried.value, 0.5), head(carried.value, 0.5, true), 1e-9));
  assert.ok(head(carried.value, 0.6) > head(plain.value, 0.6));
  for (const t of [1, 2, 0.95]) assert.equal(head(carried.value, t), head(plain.value, t));
});

test("a redirected cut lets the rest of the interrupted movement go on beneath the next one", () => {
  const rise = action({ type: "add", props: { ...span, rise: { start: "start", end: "peak" }, fall: 0, angles: { head: [12, 0, 0] } } });
  const cut: IHumanAction = { ...rise, carry: { seconds: null, keep: [] }, row: { ...rise.row, interval: { start: 0, end: 0.5 } } };
  const lean = (name: "head" | "chest") => action({ type: "add", props: { ...span, rise: { start: "start", end: "peak" }, fall: 0,
    angles: { [name]: [5, 0, 0] } } }, 0.5);
  const whole = prepareHumanTracks(actor, rig, [rise]);
  assert.ok(whole.success);
  const head = (plan: typeof whole.value, t: number, left = false): number =>
    plan.at(t, left).motion!.pose.joints.find((joint) => joint.bone === "head")!.flexion!;
  for (const [name, more] of [["chest", 0], ["head", 5]] as const) {
    const plan = prepareHumanTracks(actor, rig, [cut, lean(name)]);
    assert.ok(plan.success, plan.success ? undefined : JSON.stringify(plan.errors));
    assert.ok(nclose(head(plan.value, 0.5), head(plan.value, 0.5, true), 1e-9));
    // At one second the first movement is over and the second one is halfway.
    for (const [t, share] of [[1, 0.5], [0.5, 0], [1.5, 1], [2, 1]] as const)
      assert.ok(nclose(head(plan.value, t), head(whole.value, t) + more * share, 1e-9));
    const h = 1e-4;
    assert.ok(nclose((head(plan.value, 0.5 + h) - head(plan.value, 0.5)) / h, 22.5, 0.05));
  }
  // An arm on guard stays as the cut finds it, while the head goes on.
  const armed: IAutoMovieSkeleton = { ...skeleton, bones: [...skeleton.bones,
    bone("leftShoulder", "chest", 0.15, 0.08), bone("leftUpperArm", "leftShoulder", 0, 0.12)] };
  const fk = K.prepareResolvePose(armed, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const armRig: IRig = { ...rig, skeleton: armed, resolve: (pose) => K.indexResolvedBones(fk(pose)),
    parents: new Map(armed.bones.map(({ bone, parent }) => [bone, parent])) };
  const raise = action({ type: "add", props: { ...span, rise: { start: "start", end: "peak" }, fall: 0,
    angles: { head: [12, 0, 0], leftUpperArm: [0, 10, 0] } } });
  const guarded = prepareHumanTracks(
    { ...actor, bones: armRig.resolve!({ skeleton: armed.id, root: null, joints: [] }) }, armRig,
    [{ ...raise, carry: { seconds: null, keep: ["guard"] }, row: cut.row }, lean("chest")]);
  assert.ok(guarded.success, guarded.success ? undefined : JSON.stringify(guarded.errors));
  const arm = (t: number, left = false): number =>
    guarded.value.at(t, left).motion!.pose.joints.find((joint) => joint.bone === "leftUpperArm")!.abduction!;
  // Halfway through the rise the arm has made half of its ten degrees from the horizontal.
  assert.ok(nclose(arm(0.5, true), 95, 1e-9));
  for (const t of [0.5, 0.75, 1, 2]) assert.ok(nclose(arm(t), arm(0.5, true), 1e-9));
  assert.ok(nclose(head(guarded.value, 1), head(whole.value, 1), 1e-9));
});

test("a planted foot keeps its contact and its place through a cut, with a decay and without one", () => {
  const nod = action({ type: "add", props: { ...span, angles: { head: [12, 0, 0] } } });
  const plant: IHumanAction.Part = { type: "contact", props: { start: "start", end: "end", kind: "plant", part: "leftFoot",
    support: { kind: "ground", height: 0 } } };
  const source: IHumanAction = { ...nod, parts: [plant, ...nod.parts], row: { ...nod.row, interval: { start: 0, end: 0.5 } } };
  const lean = action({ type: "add", props: { ...span, angles: { chest: [5, 0, 0] } } }, 0.5);
  const next: IHumanAction = { ...lean, parts: [{ type: "entered", props: {} }, ...lean.parts] };
  for (const carry of [undefined, { seconds: 0.4, keep: [] }, { seconds: 0.4, keep: ["stanceFoot"] }] as const) {
    const plan = prepareHumanTracks(actor, rig, [{ ...source, carry }, next]);
    assert.ok(plan.success, plan.success ? undefined : JSON.stringify(plan.errors));
    assert.ok(plan.value.contacts.some(({ part, start, end }) => part === "leftFoot" && start === 0.5 && end === 3.5));
    for (const [t, left] of [[0.5, true], [0.5, false], [0.6, false], [2, false]] as const) {
      const { bones, pose } = plan.value.at(t, left);
      assert.ok(vclose(Rigid.preparePoint(pose?.frame ?? actor.root)(bones![Index.leftFoot]!.worldPosition),
        actor.bones![Index.leftFoot]!.worldPosition, 1e-12));
    }
  }
});

test("hip-relative turns saturate the chest, preserve head facing and never accumulate", () => {
  function turn(degrees: number): IHumanAction.Part {
    return { type: "trunkTurn", props: { ...span, fall: 0, by: { type: "yaw", from: "hips", degrees }, righting: true } };
  }
  const bound = prepareHumanTracks(actor, rig, [action(turn(70)), action(turn(70), 3)]);
  assert.ok(bound.success);
  for (const t of [6, 0.5, 1, 3.5]) {
    const posed = bound.value.at(t, true);
    const yaw = t === 0.5 ? 35 : 70;
    assert.ok(nclose(posed.bones![Index.chest]!.worldRotation.y, Math.sin(yaw * Math.PI / 360), 1e-12));
    assert.ok(nclose(posed.bones![Index.head]!.worldRotation.y, 0, 1e-12));
  }
  assert.equal(prepareHumanTracks(actor, rig, [action(turn(81))]).success, false);
});

test("a hand contact freezes the lean direction once and holds both feet through recovery", () => {
  const reaction = action({ type: "trunkLean", props: {
    start: "start", end: "end", share: "hips", angle: 10, shift: 0.05,
    rise: { start: "start", end: "peak" }, fall: { start: "release", end: "end" },
    toward: { type: "target", target: { type: "site", entity: "partner", site: "indexTipRight" }, away: true },
  } });
  const touch = action({ type: "reachArm", props: { side: "right", stages: [{
    type: "goal", start: "start", end: "release", touch: true,
    goal: { effector: { type: "hand", side: "right", surface: "indexTip" },
      target: { type: "site", entity: "a", site: "chestLeft" }, track: "live" },
  }] } });
  const partner = { ...touch, row: { ...touch.row, performer: "partner" } };
  let reads = 0;
  const material: IRig = { ...rig, sites: new Map([["chestLeft", {
    bone: "chest", get frame() {
      ++reads;
      return { position: { x: 0.05, y: 0, z: 0.1 }, rotation: actor.root.rotation };
    },
  }]]) };
  assert.ok(!prepareHumanTracks(actor, material, [reaction]).success);
  const plan = prepareHumanTracks(actor, material, [reaction, partner]);
  assert.ok(plan.success);
  for (const t of [2, 0.4, 2.4, 1, 3, 1]) {
    const sample = plan.value.at(t, true);
    assert.deepEqual(sample.errors, []);
    const world = Rigid.preparePoint(sample.route!.root);
    for (const foot of [Index.leftFoot, Index.rightFoot])
      assert.ok(vclose(world(sample.bones![foot]!.worldPosition), actor.bones![foot]!.worldPosition, 1e-12));
    if (t === 1) {
      const chest = world(sample.bones![Index.chest]!.worldPosition);
      assert.ok(chest.x < 0 && chest.z < 0);
    }
  }
  assert.equal(reads, 1);
});

test("a composed forward offset admits one adjacent float but still refuses a skew shin", () => {
  const part: IHumanAction.Part = { type: "trunkCrouch", props: {
    ...span, depth: { type: "knee", degrees: 35 }, pitch: 20,
  } };
  const hip = -0.01805772497558594;
  for (const z of [Math3.adjacentFloat64(hip, true), hip + 0.001]) {
    const body = { ...rig, resolve(pose: Parameters<NonNullable<IRig["resolve"]>>[0]) {
      return rig.resolve!(pose).map((item) => item && ({ ...item, worldPosition: { ...item.worldPosition,
        z: item.bone.endsWith("UpperLeg") ? hip : z } }));
    } };
    assert.equal(prepareHumanTracks(actor, body, [action(part)]).success, z < hip + 0.001);
  }
});

test("a measured crouch drops the hips over planted feet and respects the ankle limit", () => {
  const measured: IRig = { ...rig, measures: new Map([["stature", 1.6]]) };
  // A 200 mm drop on two 400 mm links would require acos(0.75)
  // dorsiflexion, beyond the default 39 degree ankle limit.
  for (const depth of [0.04, { shares: { stature: 0.025 } }, 0.2, -0.01, 0.9]) {
    const bound = prepareHumanTracks(actor, measured, [action({ type: "trunkCrouch",
      props: { ...span, depth, pitch: 6 } })]);
    if (depth === -0.01 || depth === 0.9) {
      assert.equal(bound.success, false);
      continue;
    }
    assert.ok(bound.success);
    for (const t of [1, 2.25, 0.5, 3, 1]) {
      const posed = bound.value.at(t, true);
      const point = Rigid.preparePoint(posed.route?.root ?? posed.pose?.frame ?? actor.root);
      for (const foot of [Index.leftFoot, Index.rightFoot])
        assert.ok(vclose(point(posed.bones![foot]!.worldPosition), actor.bones![foot]!.worldPosition, 1e-12));
      if (t === 1) {
        const hip = point(posed.bones![Index.leftUpperLeg]!.worldPosition);
        assert.ok(Math.abs(hip.y - (0.9 - (depth === 0.2 ? 0.2 : 0.04))) < 1e-12);
        assert.ok(depth === 0.2 ? hip.z < 0 : Math.abs(hip.z) < 1e-12);
      }
    }
  }
});

test("a recoil takes its outgoing angular velocity at impact, stopping at peak", () => {
  function recoil(speed: number) {
    return prepareHumanTracks(actor, rig, [action({ type: "trunkLean", props: {
      start: "start", end: "end", share: "hips", angle: 10, recoil: speed,
      rise: { start: "start", end: "peak" }, fall: { start: "release", end: "end" },
      toward: { type: "heading", azimuth: 180 },
    } })]);
  }
  const track = recoil(100);
  assert.ok(track.success);
  for (const t of [1, 0, 0.5, 0, 2, 3]) {
    const sample = track.value.at(t, false);
    const pose = sample.pose!;
    if (t === 0 || t === 1)
      assert.ok(nclose(pose.angularVelocity!.x, t === 0 ? -100 * Math.PI / 180 : 0, 1e-12));
    const world = Rigid.preparePoint(pose.frame!);
    for (const foot of [Index.leftFoot, Index.rightFoot])
      assert.ok(vclose(world(sample.bones![foot]!.worldPosition), actor.bones![foot]!.worldPosition, 1e-12));
  }
  for (const speed of [0, -1, Infinity]) assert.ok(!recoil(speed).success);
});

test("a standing shift and a knee crouch keep both ankles fixed throughout the descent", () => {
  const parts: IHumanAction.Part[] = [
    { type: "trunkLean", props: { ...span, toward: { type: "heading", azimuth: 180 }, angle: 15, shift: 0.08 } },
    { type: "trunkCrouch", props: { ...span, depth: { type: "knee", degrees: 35 }, pitch: 20 } },
  ];
  for (const part of parts) {
    const bound = prepareHumanTracks(actor, rig, [action(part)]);
    assert.ok(bound.success);
    for (const t of [1, 0.5, 2.25, 3]) {
      const posed = bound.value.at(t, true);
      const point = Rigid.preparePoint(posed.route?.root ?? posed.pose?.frame ?? actor.root);
      for (const foot of [Index.leftFoot, Index.rightFoot])
        assert.ok(vclose(point(posed.bones![foot]!.worldPosition), actor.bones![foot]!.worldPosition, 1e-12));
      if (t === 1) assert.ok(point(posed.bones![Index.hips]!.worldPosition).y < 1);
    }
  }
});

test("a within-chest lean brings the sternum to a sagittal target over planted feet and refuses an out-of-plane target", () => {
  const chestRig: IRig = {
    ...rig,
    sites: new Map([["sternum", { bone: "chest", frame: { position: { x: 0, y: 0, z: 0.12 }, rotation: actor.root.rotation } }]]),
  };
  const target = { x: 0, y: 1.2, z: 0.18 };
  const part: IHumanAction.Part = {
    type: "trunkLean",
    props: {
      ...span,
      within: [{
        effector: { type: "chest" },
        target: { type: "world", transform: { position: target, rotation: actor.root.rotation } },
      }],
    },
  };
  const bound = prepareHumanTracks(actor, chestRig, [action(part)]);
  assert.ok(bound.success, bound.success ? undefined : JSON.stringify(bound.errors));
  for (const t of [0, 0.5, 1, 2, 3]) {
    const posed = bound.value.at(t, true);
    const frame = posed.route?.root ?? posed.pose?.frame ?? actor.root;
    const world = Rigid.preparePoint(frame);
    for (const foot of [Index.leftFoot, Index.rightFoot])
      assert.ok(vclose(world(posed.bones![foot]!.worldPosition), actor.bones![foot]!.worldPosition, 1e-6));
    if (t === 1 || t === 2) {
      const chest = posed.bones![Index.chest]!;
      const sternum = Rigid.preparePoint(Rigid.prepareCompose(frame)(Rigid.bone(chest)))({ x: 0, y: 0, z: 0.12 });
      assert.ok(vclose(sternum, target, 1e-3), `sternum ${JSON.stringify(sternum)} vs ${JSON.stringify(target)}`);
    }
  }
  const offPlane = prepareHumanTracks(actor, chestRig, [action({
    type: "trunkLean",
    props: {
      ...span,
      within: [{
        effector: { type: "chest" },
        target: { type: "world", transform: { position: { x: 0.25, y: 1.2, z: 0.18 }, rotation: actor.root.rotation } },
      }],
    },
  })]);
  assert.equal(offPlane.success, false);
  // A field of the goal that the lean does not read is refused by its name.
  const eased = prepareHumanTracks(actor, chestRig, [action({ type: "trunkLean", props: { ...span, within: [{
    effector: { type: "chest" }, target: { type: "world", transform: { position: target, rotation: actor.root.rotation } },
    setback: 0.1,
  }] } })]);
  assert.ok(!eased.success && eased.errors[0]!.value === "setback");
});

test("a trunk lean or crouch entered from flexed legs fits both planted legs independently", () => {
  const bentJoints: IAutoMovieJointPose[] = [
    { bone: "leftUpperLeg", flexion: 12, abduction: 0, twist: 0 },
    { bone: "leftLowerLeg", flexion: 20, abduction: 0, twist: 0 },
    { bone: "leftFoot", flexion: 8, abduction: 0, twist: 0 },
    { bone: "rightUpperLeg", flexion: 12, abduction: 0, twist: 0 },
    { bone: "rightLowerLeg", flexion: 20, abduction: 0, twist: 0 },
    { bone: "rightFoot", flexion: 8, abduction: 0, twist: 0 },
  ];
  const pose = { skeleton: skeleton.id, root: null, joints: bentJoints };
  const bentActor = { ...actor, motion: { pose, expression: null }, bones: rig.resolve!(pose) };
  for (const part of [
    { type: "trunkCrouch", props: { ...span, depth: 0.04, pitch: 6 } } as IHumanAction.Part,
    { type: "trunkLean", props: { ...span, toward: { type: "heading", azimuth: 0 }, angle: 12 } } as IHumanAction.Part,
  ]) {
    const bound = prepareHumanTracks(bentActor, rig, [action(part)]);
    assert.ok(bound.success, bound.success ? undefined : JSON.stringify(bound.errors));
    for (const t of [0, 0.5, 1, 2, 3]) {
      const posed = bound.value.at(t, true);
      const frame = posed.route?.root ?? posed.pose?.frame ?? bentActor.root;
      const world = Rigid.preparePoint(frame);
      for (const foot of [Index.leftFoot, Index.rightFoot])
        assert.ok(vclose(world(posed.bones![foot]!.worldPosition), bentActor.bones![foot]!.worldPosition, 1e-4));
    }
  }
});

test("joint addition reports typed infeasible termination and witness on locked clavicle twist while admitting in-range protraction", () => {
  const shoulderSkeleton: IAutoMovieSkeleton = {
    ...skeleton,
    bones: [
      ...skeleton.bones,
      bone("leftShoulder", "chest", 0.15, 0.08),
      bone("rightShoulder", "chest", 0.15, -0.08),
    ],
  };
  const fk = K.prepareResolvePose(shoulderSkeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const shoulderRig: IRig = {
    ...rig,
    skeleton: shoulderSkeleton,
    resolve: (pose) => K.indexResolvedBones(fk(pose)),
    parents: new Map(shoulderSkeleton.bones.map(({ bone, parent }) => [bone, parent])),
  };
  const shoulderActor = {
    ...actor,
    bones: shoulderRig.resolve!({ skeleton: shoulderSkeleton.id, root: null, joints: [] }),
  };

  const refused = prepareHumanTracks(shoulderActor, shoulderRig, [action({
    type: "add",
    props: { ...span, angles: { leftShoulder: [0, 0, 6] } },
  })]);
  assert.equal(refused.success, false);
  const err = refused.errors[0]!;
  assert.equal(err.kind, "range");
  assert.deepEqual(err.segments, ["leftShoulder", "twist"]);
  assert.equal(err.termination, "infeasible");
  assert.deepEqual(err.witness, {
    task: "leftShoulder.twist",
    measured: 6,
    bound: 0,
    unit: "deg",
    signedSlack: -6,
    romExcessDegrees: 6,
  });

  const admitted = prepareHumanTracks(shoulderActor, shoulderRig, [action({
    type: "add",
    props: { ...span, angles: { leftShoulder: [12, 6, 0], rightShoulder: [12, 6, 0] } },
  })]);
  assert.ok(admitted.success, admitted.success ? undefined : JSON.stringify(admitted.errors));
  const atPeak = admitted.value.at(1, false);
  const left = atPeak.motion?.pose.joints.find((j) => j.bone === "leftShoulder");
  assert.ok(left && nclose(left.flexion ?? 0, 12, 1e-12) && nclose(left.abduction ?? 0, 6, 1e-12) && nclose(left.twist ?? 0, 0, 1e-12));
});

test("constant-hold joint addition certifies swing-twist joints via joint ROM scan", () => {
  const armSkeleton: IAutoMovieSkeleton = {
    ...skeleton,
    bones: [
      ...skeleton.bones,
      bone("leftShoulder", "chest", 0.15, 0.08),
      bone("leftUpperArm", "leftShoulder", 0, 0.12),
    ],
  };
  const fk = K.prepareResolvePose(armSkeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const armRig: IRig = {
    ...rig,
    skeleton: armSkeleton,
    resolve: (pose) => K.indexResolvedBones(fk(pose)),
    parents: new Map(armSkeleton.bones.map(({ bone, parent }) => [bone, parent])),
  };
  const armActor = {
    ...actor,
    bones: armRig.resolve!({ skeleton: armSkeleton.id, root: null, joints: [] }),
  };

  const hold = { start: "start", end: "end", rise: 0, fall: 0 };
  const admitted = prepareHumanTracks(armActor, armRig, [action({
    type: "add",
    props: { ...hold, angles: { leftUpperArm: [0, 10, 0] } },
  })]);
  assert.ok(admitted.success, admitted.success ? undefined : JSON.stringify(admitted.errors));
  const atMid = admitted.value.at(1.5, false);
  const upperArm = atMid.motion?.pose.joints.find((j) => j.bone === "leftUpperArm");
  assert.ok(upperArm && nclose(upperArm.abduction ?? 0, 100, 1e-12));

  const excessive = prepareHumanTracks(armActor, armRig, [action({
    type: "add",
    props: { ...hold, angles: { leftUpperArm: [0, 0, 160] } },
  })]);
  assert.equal(excessive.success, false);
  assert.equal(excessive.errors[0]!.kind, "range");
  assert.equal(excessive.errors[0]!.termination, "infeasible");
  assert.equal(excessive.errors[0]!.witness?.task, "leftUpperArm.twist");
});

test("trunkTurn resolves self-referenced aimed archery targets against the entered rig", () => {
  const eyeSkeleton: IAutoMovieSkeleton = {
    ...skeleton,
    bones: [...skeleton.bones, bone("rightEye", "head", 0.05, -0.03)],
  };
  const fk = K.prepareResolvePose(eyeSkeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const eyeRig: IRig = {
    ...rig,
    skeleton: eyeSkeleton,
    resolve: (pose) => K.indexResolvedBones(fk(pose)),
    parents: new Map(eyeSkeleton.bones.map(({ bone, parent }) => [bone, parent])),
  };
  const eyeActor = {
    ...actor,
    bones: eyeRig.resolve!({ skeleton: eyeSkeleton.id, root: null, joints: [] }),
  };
  const turned = prepareHumanTracks(eyeActor, eyeRig, [action({
    type: "trunkTurn",
    props: {
      start: "start", end: "end", rise: 0.5, fall: 0,
      by: {
        type: "target",
        target: {
          type: "proportional",
          of: {
            type: "aimed",
            at: { type: "link", link: "rightEye" },
            toward: { type: "world", transform: { position: { x: 8, y: 1.6, z: 6 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
            roll: { type: "root" },
          },
          x: { metres: 10 },
        },
        most: 35,
        track: "live",
      },
    },
  })]);
  assert.ok(turned.success, turned.success ? undefined : JSON.stringify(turned.errors));
  const atPeak = turned.value.at(1.5, false);
  const spine = atPeak.motion?.pose.joints.find((j) => j.bone === "spine")?.twist ?? 0;
  const chest = atPeak.motion?.pose.joints.find((j) => j.bone === "chest")?.twist ?? 0;
  assert.ok(Math.abs(spine + chest) > 10 && Math.abs(spine + chest) <= 35 + 1e-6);
});

test("trunkTurn share hips pivots the pelvis over planted feet and admits sub-refinement anatomical toe asymmetry in raised crouch", () => {
  const turned = prepareHumanTracks(actor, rig, [action({
    type: "trunkTurn",
    props: { ...span, by: { type: "yaw", degrees: 25 }, share: "hips" },
  })]);
  assert.ok(turned.success, turned.success ? undefined : JSON.stringify(turned.errors));
  const initialBones = actor.bones!;
  for (const t of [0, 0.5, 1, 2, 2.5, 3]) {
    const posed = turned.value.at(t, true);
    const frame = posed.route?.root ?? posed.pose?.frame ?? actor.root;
    const world = Rigid.preparePoint(frame);
    for (const side of ["left", "right"] as const) {
      const foot = Index[`${side}Foot`];
      assert.ok(vclose(world(posed.bones![foot]!.worldPosition), initialBones[foot]!.worldPosition, 1e-3));
    }
  }

  // A foot that pivots keeps its ball and turns as far as the pelvis does.
  const ball = { x: 0, y: -0.08, z: 0.14 };
  const balls: IRig = { ...rig, sites: new Map((["left", "right"] as const).map((side) =>
    [side === "left" ? "ballLeft" : "ballRight", { bone: `${side}Foot`, frame: { position: ball, rotation: actor.root.rotation } }] as const)) };
  const pivot = { ...span, by: { type: "yaw", degrees: 25 }, feet: "pivot" } as const;
  const pivoted = prepareHumanTracks(actor, balls, [action({ type: "trunkTurn", props: { ...pivot, share: "hips" } })]);
  assert.ok(pivoted.success, pivoted.success ? undefined : JSON.stringify(pivoted.errors));
  for (const t of [0, 0.5, 1, 2, 2.5, 3]) {
    const posed = pivoted.value.at(t, true);
    const world = Rigid.prepareCompose(posed.pose?.frame ?? actor.root);
    const half: number = (t === 0 || t === 3 ? 0 : t === 1 || t === 2 ? 25 : 12.5) * Math.PI / 360;
    for (const side of ["left", "right"] as const) {
      const foot = Index[`${side}Foot`];
      const placed = world(Rigid.bone(posed.bones![foot]!));
      assert.ok(vclose(Rigid.preparePoint(placed)(ball), Rigid.preparePoint(Rigid.bone(initialBones[foot]!))(ball), 1e-3));
      assert.ok(nclose(Math.abs(placed.rotation.y), Math.sin(half), 1e-3));
    }
  }
  assert.ok(!prepareHumanTracks(actor, rig, [action({ type: "trunkTurn", props: { ...pivot, share: "hips" } })]).success);
  assert.ok(!prepareHumanTracks(actor, balls, [action({ type: "trunkTurn", props: pivot })]).success);

  // Real human skeletons can differ by nanometres between left and right toe
  // sockets; a raised-heel crouch admits asymmetry bounded by FILM_REFINEMENT / 2.
  const asymRig: IAutoMovieSkeleton = {
    ...skeleton,
    bones: [
      ...skeleton.bones,
      { ...bone("leftToes", "leftFoot", -0.06), rest: { ...Transform.identity(), translation: { x: 0, y: -0.06, z: 0.15 } } },
      { ...bone("rightToes", "rightFoot", -0.06), rest: { ...Transform.identity(), translation: { x: 0, y: -0.06 - 1e-8, z: 0.15 + 1e-8 } } },
    ],
  };
  const fk = K.prepareResolvePose(asymRig, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const measured: IRig = {
    ...rig,
    skeleton: asymRig,
    resolve: (p) => K.indexResolvedBones(fk(p)),
    parents: new Map(asymRig.bones.map(({ bone, parent }) => [bone, parent])),
  };
  const initial = measured.resolve!({ skeleton: asymRig.id, root: null, joints: [] });
  const crouch = prepareHumanTracks({ ...actor, bones: initial }, measured, [action({
    type: "trunkCrouch",
    props: { ...span, depth: { type: "knee", degrees: 150, heels: "up" }, pitch: 20 },
  })]);
  assert.ok(crouch.success, crouch.success ? undefined : JSON.stringify(crouch.errors));
});

test("ramped coupled addition certifies swing-twist paths, lateral trunkLean shifts hips over planted feet, and deep flat-heel crouch transfers excess pitch to spine", () => {
  const armSkeleton: IAutoMovieSkeleton = {
    ...skeleton,
    bones: [
      ...skeleton.bones,
      bone("leftShoulder", "chest", 0.15, 0.08),
      bone("leftUpperArm", "leftShoulder", 0, 0.12),
    ],
  };
  const fk = K.prepareResolvePose(armSkeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const armRig: IRig = {
    ...rig,
    skeleton: armSkeleton,
    resolve: (pose) => K.indexResolvedBones(fk(pose)),
    parents: new Map(armSkeleton.bones.map(({ bone, parent }) => [bone, parent])),
  };
  const armActor = {
    ...actor,
    bones: armRig.resolve!({ skeleton: armSkeleton.id, root: null, joints: [] }),
  };

  // Ramped coupled addition within swing-twist ROM succeeds; exceeding ROM fails with witness.
  const ramped = prepareHumanTracks(armActor, armRig, [action({
    type: "add",
    props: { ...span, angles: { leftUpperArm: [75, 55, 0] } },
  })]);
  assert.ok(ramped.success, ramped.success ? undefined : JSON.stringify(ramped.errors));
  const outOfRange = prepareHumanTracks(armActor, armRig, [action({
    type: "add",
    props: { ...span, angles: { leftUpperArm: [0, 0, 160] } },
  })]);
  assert.equal(outOfRange.success, false);
  assert.equal(outOfRange.errors[0]!.kind, "range");

  // Lateral standing weight shift (azimuth = 90) moves hips laterally with both ankles planted.
  const shifted = prepareHumanTracks(actor, rig, [action({
    type: "trunkLean",
    props: { ...span, toward: { type: "heading", azimuth: 90 }, shift: 0.1 },
  })]);
  assert.ok(shifted.success, shifted.success ? undefined : JSON.stringify(shifted.errors));
  for (const t of [0, 0.5, 1, 2, 3]) {
    const posed = shifted.value.at(t, true);
    const frame = posed.route?.root ?? posed.pose?.frame ?? actor.root;
    const world = Rigid.preparePoint(frame);
    for (const side of ["left", "right"] as const) {
      const foot = Index[`${side}Foot`];
      assert.ok(vclose(world(posed.bones![foot]!.worldPosition), actor.bones![foot]!.worldPosition, 1e-3));
    }
    if (t === 1) {
      const hips = world(posed.bones![Index.hips]!.worldPosition);
      assert.ok(nclose(hips.x, 0.1, 1e-4), `expected hips.x = 0.1, got ${hips.x}`);
    }
  }

  // Deep flat-heel crouch (145 deg knee, 25 deg pitch) transfers excess pelvic pitch to spine within hip ROM.
  const deep = prepareHumanTracks(actor, rig, [action({
    type: "trunkCrouch",
    props: { ...span, depth: { type: "knee", degrees: 145 }, pitch: 25 },
  })]);
  assert.ok(deep.success, deep.success ? undefined : JSON.stringify(deep.errors));
  const peak = deep.value.at(1, false);
  const leftHip = peak.motion!.pose.joints.find((j) => j.bone === "leftUpperLeg");
  const leftKnee = peak.motion!.pose.joints.find((j) => j.bone === "leftLowerLeg");
  assert.ok(leftHip && leftHip.flexion! <= 120 + 1e-9);
  assert.ok(leftKnee && nclose(leftKnee.flexion!, 145, 1e-9));
});
