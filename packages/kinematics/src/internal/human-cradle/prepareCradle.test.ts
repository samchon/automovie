import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareGoalFits } from "../human-action/prepareGoalFits";
import { prepareGripGoals } from "../human-action/prepareGripGoals";
import type { ICustodyAction } from "../human-custody/ICustodyAction";
import type { IHold } from "../human-custody/IHold";
import { publishHold } from "../human-custody/publishHold";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { prepareCradle } from "./prepareCradle";

const start: number = 4;
const held: number = start + 0.9;
const end: number = held + 2;
const root: Frame = { position: { x: 2, y: 0, z: 1 }, rotation: Q.identity() };
// Seat origin and rear nape of the 0.46 m bundle with a 0.12 m head
// and 0.12 m depth in the household task. Site +Y is the outward normal.
const seat: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } };
const nape: Frame = { position: { x: 0, y: 0.34, z: -0.06 },
  rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90) };
const sway = { amplitude: 0.03, period: 1.2 };

function fixture(crook: Side, supportingLink: number = 0.25) {
  const other: Side = crook === "left" ? "right" : "left";
  // Equal-link analytical rig (ozz-animation 744eb9d, IKTwoBoneJob Pole
  // test), scaled to a quarter metre per link with separate hand offsets.
  function bone(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number): IAutoMovieBone {
    return { bone, parent, rest: { ...Transform.identity(), translation: { x, y: 0, z: 0 } }, constraint: null };
  }
  const right: number = other === "right" ? -supportingLink : -0.25;
  const left: number = other === "left" ? supportingLink : 0.25;
  const skeleton: IAutoMovieSkeleton = { id: "rig", bones: [
    bone("hips", null, 0),
    bone("rightUpperArm", "hips", -0.125), bone("rightLowerArm", "rightUpperArm", right),
    bone("rightHand", "rightLowerArm", right),
    bone("leftUpperArm", "hips", 0.125), bone("leftLowerArm", "leftUpperArm", left),
    bone("leftHand", "leftLowerArm", left),
  ] };
  const grip: string = crook === "left" ? "gripLeft" : "gripRight";
  const palm: string = other === "left" ? "palmLeft" : "palmRight";
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const sites = new Map<string, { bone: IAutoMovieBone["bone"]; frame: Frame }>([
    [grip, { bone: `${crook}Hand`, frame: { ...seat, position: { x: 0, y: -0.04, z: 0 } } }],
    [palm, { bone: `${other}Hand`, frame: { ...seat, position: { x: 0, y: -0.025, z: 0 } } }],
  ]);
  const rig: IRig = {
    skeleton, sites, parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])),
    resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  };
  const owner: Reader.ISubject = {
    id: "a", root, placement: null, frames: [], motion: null, clinical: null, polygon: null,
    velocity: null, angularVelocity: null, surfaces: [], bindings: [], travel: [], limbs: [],
    layers: [], coverage: null, bones: rig.resolve!({ skeleton: skeleton.id, root: null, joints: [] }),
  };
  const row: Reader.IAction = {
    performer: "a", action: "rock", program: "rock", occurrence: { root: "rock", path: [], iterations: [] },
    role: null, overlay: null, entry: start, interval: { start, end }, decisive: null,
    requested: undefined, entryBase: null, exitBase: null, defaults: [], variations: [], events: [],
    instants: [{ name: "held", filmSecond: held }],
  };
  const affordances = new Map([["seat", seat], ["nape", nape]]);
  const times = new Map([["held", held], ["entry", start]]);
  const context: ICustodyAction = {
    row, times, rigs: new Map([["a", rig]]), arms: [],
    props: { declarations: [], sites: new Map([["bundle", affordances]]) },
    base: () => owner, moving: () => false, resolve: () => assert.fail("no external target"),
  };
  const contacts: Reader.IContact[] = [];
  const hold: IHold = {
    index: 0, performer: "a", prop: "bundle", paths: [], requiredUntil: start,
    grips: [{ side: crook, site: "seat", local: seat, start: 0, end: end + 1 }],
  };
  function prepare(rock?: typeof sway, time: string = "held") {
    const part: Extract<IHumanAction.Part, { type: "custodyCradle" }> = {
      type: "custodyCradle", props: { prop: "bundle", time, crook, sway: rock },
    };
    return prepareCradle(context, hold, part, rig, contacts);
  }
  return { context, hold, prepare, contacts, grip, palm, sites, rig, owner, affordances };
}

for (const side of ["left", "right"] as const) {
  test(`the ${side} grip rocks about the shoulder while the opposite palm follows the nape`, () => {
    const { prepare, context, hold, contacts, owner, grip, palm, rig } = fixture(side);
    const prepared = prepare(sway);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    publishHold(hold, [{ row: context.row, parts: [] }], context.arms, contacts);
    const carry = contacts.find((item) => item.kind === "grip");
    const bear = contacts.find((item) => item.kind === "bear");
    assert.ok(carry && carry.part === side + "Hand" && carry.start === start && carry.end === end);
    assert.ok(bear && bear.part !== carry.part && bear.start === held && bear.end === end);
    assert.ok(bear.support.kind === "prop" && bear.support.point === "nape");
    assert.equal(bear.load, undefined);
    const goals = prepareGripGoals(context.arms, context.rigs);
    assert.ok(goals.success);
    const fits = prepareGoalFits(goals.value, context.rigs, end);
    assert.ok(fits.success);
    const fit = fits.value.get("a")!;
    function sample(filmSecond: number) {
      const result = fit({ filmSecond }, owner);
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      const bones = result.value.bones!;
      const elbow = bones[Index[`${side}LowerArm`]]!.worldPosition;
      const handle = rigSite(rig, bones, grip)!;
      const support = rigSite(rig, bones, palm)!;
      const bundle = Rigid.prepareParent(seat)(handle);
      const neck = Rigid.prepareCompose(bundle)(nape);
      // Shared limb fits require the endpoint error to stay within 1 mm.
      if (filmSecond >= held) {
        assert.ok(vclose(support.position, neck.position, 0.001));
        const up = { x: 0, y: 1, z: 0 };
        assert.ok(vclose(Q.rotateVector(support.rotation, up),
          V.scale(Q.rotateVector(neck.rotation, up), -1), 1e-9));
        assert.ok(nclose(neck.position.x, elbow.x, 0.001));
        assert.ok(nclose(neck.position.z, elbow.z, 0.001));
        assert.ok(neck.position.y > elbow.y);
      }
      return { elbow, handle, support };
    }
    const swept = sample(held + sway.period / 4);
    const first = sample(held);
    assert.ok(nclose(swept.elbow.x - first.elbow.x, sway.amplitude, 0.001));
    assert.ok(vclose(sample(held + sway.period).elbow, first.elbow, 0.001));
    assert.ok(vclose(sample(held + sway.period / 4).elbow, swept.elbow, 1e-12));
    const entering = sample(start);
    assert.ok(vclose(entering.handle.position, rigSite(rig, owner.bones!, grip)!.position, 0.001));
    assert.ok(vclose(entering.support.position, rigSite(rig, owner.bones!, palm)!.position, 0.001));
    const approaching = sample(held - 1e-6);
    assert.ok(vclose(approaching.handle.position, first.handle.position, 0.001));
    assert.ok(vclose(approaching.support.position, first.support.position, 0.001));
    const last = sample(end);
    assert.ok(!vclose(last.elbow, first.elbow, 0.001));
    const path = hold.paths[0]!;
    assert.ok(vclose(path.at(end + 1, owner).position, path.at(end, owner).position, 1e-12));
  });
}

test("a still cradle starts at the preceding carried pose and keeps the prop fixed in the moving root", () => {
  const { hold, prepare, owner } = fixture("right");
  const before: Frame = { ...root, position: { x: 1.8, y: -0.2, z: 1.2 } };
  hold.paths.push({ start: 0, stop: start, action: "lift", at: () => before });
  assert.ok(prepare().success);
  const path = hold.paths[1]!;
  assert.ok(vclose(path.at(start, owner).position, before.position, 1e-12));
  assert.ok(vclose(path.at(held, owner).position, path.at(end, owner).position, 1e-12));
  const moved = { ...owner, root: { ...root, position: { ...root.position, z: 3 } } };
  assert.ok(nclose(path.at(end, moved).position.z - path.at(held, owner).position.z, 2, 1e-12));
});

test("a short supporting arm reaches the near quarter but cannot follow the far swing", () => {
  // The support wrist is about 0.322 m from its shoulder at centre and
  // over 0.34 m away at the far excursion. A third of a metre separates them.
  const near = fixture("right", 1 / 6);
  assert.ok(near.prepare({ ...sway, period: 4 * (end - held) }).success);
  const full = fixture("right", 1 / 6);
  const result = full.prepare({ ...sway, period: end - held });
  assert.equal(result.success, false);
  assert.equal(result.errors[0]?.kind, "reach");
  assert.equal(full.contacts.length, 0);
});

test("a missing hold, palm, nape or clock and invalid rocking leave no partial custody", () => {
  for (const fault of ["hold", "palm", "nape", "clock", "zero", "amplitude", "period", "reach"] as const) {
    const { hold, prepare, context, contacts, sites, palm, affordances } = fixture("right");
    if (fault === "hold") hold.grips.length = 0;
    if (fault === "palm") sites.delete(palm);
    if (fault === "nape") affordances.delete("nape");
    const request = { amplitude: fault === "amplitude" ? 0 : fault === "reach" ? 1 : sway.amplitude,
      period: fault === "period" ? 0 : sway.period };
    const result = prepare(request, fault === "clock" ? "unknown" : fault === "zero" ? "entry" : "held");
    assert.equal(result.success, false, fault);
    if (!result.success) {
      const kind = { hold: "participant", palm: "reference", nape: "affordance", clock: "timing",
        zero: "parameter", amplitude: "parameter", period: "parameter", reach: "reach" };
      assert.equal(result.errors[0]?.kind, kind[fault]);
    }
    assert.equal(hold.paths.length + contacts.length + context.arms.length, 0, fault);
  }
});
