import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryHumanoidRomOperations as Humanoid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieJointPose,
  IAutoMovieModelProducts,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { balanceSample } from "../audit/balanceSample";
import { limbFindings } from "../human-action/limbFindings";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IWearTie } from "../human-dressing/IWearTie";
import type { prepareAdditions } from "../human-layers/prepareAdditions";
import { bearingPoints } from "../human-support/bearingPoints";
import type { IRig } from "../performance/retainedRigs";
import type { IBodyMaterial } from "./IBodyMaterial";
import type { IBodyMember } from "./IBodyMember";
import type { IBodyPin } from "./IBodyPin";
import type { IBodyTerms } from "./IBodyTerms";
import { prepareBodyFit } from "./prepareBodyFit";

const link = (bone: Bone, parent: Bone | null, x: number, y: number, z: number): IAutoMovieBone => ({
  bone, parent, constraint: null,
  rest: { translation: { x, y, z }, rotation: Q.identity(), scale: { x: 1, y: 1, z: 1 } },
});
const SIDES = [["left", 1], ["right", -1]] as const;
/** A standing figure 1.75 m tall in the T-pose that the humanoid angles are read in. */
const SKELETON: IAutoMovieSkeleton = { id: "figure", bones: [
  link("hips", null, 0, 0.95, 0), link("spine", "hips", 0, 0.12, 0), link("chest", "spine", 0, 0.14, 0),
  link("neck", "chest", 0, 0.24, 0), link("head", "neck", 0, 0.1, 0),
  ...SIDES.flatMap(([side, sign]) => [
    link(`${side}Shoulder`, "chest", sign * 0.04, 0.19, 0), link(`${side}UpperArm`, `${side}Shoulder`, sign * 0.14, 0, 0),
    link(`${side}LowerArm`, `${side}UpperArm`, sign * 0.29, 0, 0), link(`${side}Hand`, `${side}LowerArm`, sign * 0.26, 0, 0),
    link(`${side}UpperLeg`, "hips", sign * 0.09, -0.05, 0), link(`${side}LowerLeg`, `${side}UpperLeg`, 0, -0.42, 0),
    link(`${side}Foot`, `${side}LowerLeg`, 0, -0.41, 0),
  ]),
] };
const segment = (bone: Bone, mass: number, x: number, y: number, z: number) =>
  ({ bone, mass, centerOfMass: { x, y, z }, shapes: [] });
const SEGMENTS = {
  id: "figure", mass: 70, centerOfMass: { x: 0, y: 0.98, z: 0 }, collisionExclusions: [], provenance: [], joints: [],
  segments: [segment("hips", 10, 0, 0.04, 0), segment("spine", 10, 0, 0.07, 0), segment("chest", 16, 0, 0.1, 0),
    segment("head", 5, 0, 0.12, 0), ...SIDES.flatMap(([side, sign]) => [
      segment(`${side}UpperArm`, 2, sign * 0.13, 0, 0), segment(`${side}LowerArm`, 1.1, sign * 0.11, 0, 0),
      segment(`${side}Hand`, 0.4, sign * 0.07, 0, 0), segment(`${side}UpperLeg`, 7.5, 0, -0.18, 0),
      segment(`${side}LowerLeg`, 2.8, 0, -0.18, 0), segment(`${side}Foot`, 0.7, 0, -0.03, 0.06)])],
} as unknown as IAutoMovieModelProducts.IHumanSegments;
const sole = (bone: "leftFoot" | "rightFoot") => [-0.06, 0.13, 0.19].flatMap((z) =>
  [-0.035, 0.035].map((x) => ({ bone, local: { x, y: -0.07, z } })));
const MATERIAL: IBodyMaterial = { segments: SEGMENTS, soles: { leftFoot: sole("leftFoot"), rightFoot: sole("rightFoot") } };

const prepared = K.prepareResolvePose(SKELETON, AutoMovieGeometryHumanoidJointAxes, Humanoid.HUMANOID_REST_FRAMES);
const resolve = (pose: IAutoMoviePose) => K.indexResolvedBones(prepared(pose));
const RIG: IRig = { human: true, skeleton: SKELETON, resolve, sites: new Map(),
  parents: new Map(SKELETON.bones.map(({ bone, parent }) => [bone, parent])) };
const ROOT: Frame = { position: { x: 0.3, y: 0, z: -0.4 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30) };
const place = Rigid.preparePoint(ROOT);
const joint = (bone: Bone, flexion: number, abduction: number, twist: number): IAutoMovieJointPose =>
  ({ bone, flexion, abduction, twist });
/** Knees a little bent, arms down with the elbows a little bent. */
const STAND: IAutoMoviePose = { skeleton: SKELETON.id, root: { translation: { x: 0, y: -0.0126, z: 0 },
  rotation: Q.identity(), scale: { x: 1, y: 1, z: 1 } }, joints: SIDES.flatMap(([side]) => [
  joint(`${side}UpperArm`, 10, 8, 0), joint(`${side}LowerArm`, 20, 0, 0),
  joint(`${side}UpperLeg`, 10, 0, 0), joint(`${side}LowerLeg`, 20, 0, 0), joint(`${side}Foot`, 10, 0, 0)]) };
const CONTACTS: readonly Reader.IContact[] = (["leftFoot", "rightFoot"] as const).map((part) => ({
  kind: "plant", part, performer: "a", action: "stand", counterpart: null, start: 0, end: 4,
  support: { kind: "ground", height: 0 },
}));

/** The left hand asked for a place, given in the frame of the feet, by the goal alone. */
function asked(local: Vector, bend: Vector = { x: 0.5, y: 0.6, z: -0.2 },
  goal: Partial<Pick<Goal, "reach" | "rotation">> = {}): Reader.ISubject {
  const bones = resolve(STAND);
  const fitted = prepareLimbFit(RIG, "leftArm", true)!(ROOT, STAND, bones, {
    point: place(local), reach: "exact", bend: place(bend), ...goal }, "reach");
  assert.ok(fitted.success);
  return { id: "a", root: ROOT, placement: null, motion: { pose: fitted.value.pose, expression: null },
    bones: fitted.value.bones, limbs: [fitted.value.observation], polygon: null, clinical: null, frames: [],
    velocity: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 }, travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [] };
}
/** Also the right hand, resting where its joints put it. */
function accompanied(local: Vector): Reader.ISubject {
  const subject = asked(local);
  const rested = prepareLimbFit(RIG, "rightArm", true)!(ROOT, subject.motion!.pose, subject.bones!, {
    point: place({ x: -0.25, y: 0.95, z: 0.2 }), reach: "exact", bend: place({ x: -0.5, y: 0.9, z: -0.4 }) }, "reach");
  assert.ok(rested.success);
  return { ...subject, motion: { pose: rested.value.pose, expression: null }, bones: rested.value.bones,
    limbs: [...subject.limbs, rested.value.observation] };
}
const solveRead = (read: (instant: Reader.IInstant) => Reader.ISubject, options: {
  readonly events?: readonly number[]; readonly material?: IBodyMaterial | null; readonly loose?: AutoMovieHumanLimb;
  readonly added?: prepareAdditions.IOutput; readonly terms?: IBodyTerms; readonly pins?: readonly IBodyPin[] } = {}) => {
  const { movers: [mover] } = prepareBodyFit({ interval: { start: 0, end: 4 }, events: options.events ?? [1, 3], members: [{
    id: "a", rig: RIG, contacts: CONTACTS, supports: { terms: [], pins: options.pins ?? [], unbalanced: [], loads: [] },
    loose: (limb) => limb === options.loose, added: options.added ?? null,
    terms: (limb) => limb === "leftArm" ? options.terms ?? null : null,
    material: () => options.material === undefined ? MATERIAL : options.material, read,
  }] });
  return mover ? (subject: Reader.ISubject, instant: Reader.IInstant) => mover(subject, instant).subject : null;
};
const solve = (read: (second: number) => Vector, material: IBodyMaterial | null = MATERIAL) =>
  solveRead(({ filmSecond }) => asked(read(filmSecond)), { material });
const world = (subject: Reader.ISubject, bone: Bone): Frame =>
  Rigid.prepareCompose(subject.root)(Rigid.bone(subject.bones![Index[bone]]!));
const centre = (subject: Reader.ISubject): Vector => {
  const sum = SEGMENTS.segments.reduce((total, { bone, mass, centerOfMass }) => V.addScaled(total,
    Rigid.preparePoint(world(subject, bone as Bone))(centerOfMass), mass), { x: 0, y: 0, z: 0 });
  return Rigid.prepareLocalPoint(ROOT)(V.scale(sum, 1 / SEGMENTS.segments.reduce((total, { mass }) => total + mass, 0)));
};

describe("prepareBodyFit", () => {
  // The shoulder stands at 1.39 m and the arm reaches 0.55 m from it.
  const near: Vector = { x: 0.2, y: 1.2, z: 0.4 }, far: Vector = { x: 0.2, y: 1.15, z: 0.75 };

  it("leaves a reference that keeps every limit as it is", () => {
    assert.equal(solve(() => near), null);
  });

  it("leaves a body without a measure as it is", () => {
    assert.equal(solve(() => far, null), null);
  });

  it("reaches past the arm with the whole body, on planted feet and in balance", () => {
    const move = solve(() => far)!;
    assert.ok(move);
    for (const filmSecond of [0, 0.7, 1, 2.37, 4]) {
      const stated = asked(far), posed = move(stated, { filmSecond });
      assert.ok(stated.limbs.flatMap(limbFindings).length);
      assert.deepEqual(posed.limbs.flatMap(limbFindings), []);
      assert.ok(V.distance(world(posed, "leftHand").position, place(far)) <= Film.FILM_REFINEMENT);
      for (const foot of ["leftFoot", "rightFoot"] as const) {
        assert.ok(V.distance(world(posed, foot).position, world(stated, foot).position) <= Film.FILM_REFINEMENT);
        assert.ok(Q.angle(world(posed, foot).rotation, world(stated, foot).rotation) <= Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD);
      }
      // The soles stand 1.7 mm before the hips, from 60 mm behind the ankle to 190 mm before it.
      const { x, z } = centre(posed);
      assert.ok(Math.abs(x) <= 0.126 && z >= -0.059 && z <= 0.192, `${x}, ${z}`);
    }
  });

  it("changes only while the goal needs it, and without a jump", () => {
    const at = (second: number): Vector => V.prepareLerp(near, far)(Math.max(0, 1 - Math.abs(second - 2)));
    const move = solve(at)!;
    assert.ok(move);
    const shift = (filmSecond: number): number => {
      const stated = asked(at(filmSecond));
      return V.distance(world(move(stated, { filmSecond }), "chest").position, world(stated, "chest").position);
    };
    assert.ok(shift(2) > 0.03, `${shift(2)}`);
    assert.ok(shift(0) < shift(2) / 3 && shift(4) < shift(2) / 3, `${shift(0)}, ${shift(2)}, ${shift(4)}`);
    for (let k: number = 0; k < 400; ++k) assert.ok(Math.abs(shift((k + 1) / 100) - shift(k / 100)) < 0.01, `${k}`);
  });

  it("bends an arm that cannot bend as asked to the nearest side that it can", () => {
    const bends: readonly Vector[] = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ x: 0.2 + 0.5 * Math.cos(k * Math.PI / 4),
      y: 1.2 + 0.5 * Math.sin(k * Math.PI / 4), z: 0.2 }));
    const turns: number[] = bends.map((bend) => {
      const [limb] = asked(near, bend).limbs as [Reader.ILimb];
      assert.deepEqual(limbFindings(limb), []);
      return limb.swivel;
    });
    assert.ok(turns.some((turn) => turn === 0) && turns.some((turn) => Math.abs(turn) > 10), `${turns}`);
  });

  it("comes as near as it can to a place out of reach, where the finding remains", () => {
    const beyond: Vector = { x: 0.2, y: 1.2, z: 2.5 };
    const move = solve(() => beyond)!;
    const stated = asked(beyond), posed = move(stated, { filmSecond: 2 });
    assert.ok(posed.limbs[0]!.positionErrorMetres < stated.limbs[0]!.positionErrorMetres);
    assert.ok(posed.limbs.flatMap(limbFindings).length);
  });

  it("passes near a way to a hold, and keeps the hold itself", () => {
    const beyond = asked({ x: 0.2, y: 1.2, z: 2.5 }, undefined, { reach: "along" });
    assert.equal(solveRead(() => beyond), null);
    assert.deepEqual(beyond.limbs.flatMap(limbFindings), []);
    const at = (second: number): Vector => V.prepareLerp(near, far)(Math.min(1, Math.max(0, second - 1)));
    const read = ({ filmSecond }: Reader.IInstant): Reader.ISubject =>
      asked(at(filmSecond), undefined, { reach: filmSecond < 2 ? "along" : "exact" });
    const move = solveRead(read, { events: [1, 2] })!;
    for (const filmSecond of [0.5, 1.3, 1.7, 1.95, 2, 3]) {
      const posed = move(read({ filmSecond }), { filmSecond });
      assert.deepEqual(posed.limbs.flatMap(limbFindings), [], `${filmSecond}`);
      const off: number = V.distance(world(posed, "leftHand").position, place(at(filmSecond)));
      assert.ok(off < (filmSecond < 2 ? 0.03 : Film.FILM_REFINEMENT), `${filmSecond}: ${off}`);
    }
  });

  it("turns a hand that may turn on its hold once, to where the arm holds it with ease", () => {
    const rested = asked(near);
    // The hand is asked half a turn about its palm from where the arm brings it.
    const palm: Vector = { x: 0, y: 1, z: 0 };
    const point: Vector = { x: 0.08, y: -0.02, z: 0 };
    const hand: Frame = world(rested, "leftHand");
    const rotation = Q.multiply(hand.rotation, Q.prepareAxisAngle(palm)(160));
    const stated = asked(near, undefined, { rotation });
    assert.ok(stated.limbs.flatMap(limbFindings).length);
    const turned = (subject: Reader.ISubject): number =>
      Q.angle(world(subject, "chest").rotation, world(stated, "chest").rotation) / Q.DEG2RAD;
    const forced: number = turned(solveRead(() => stated)!(stated, { filmSecond: 1 }));
    const move = solveRead(() => stated, { terms: { span: null, on: null, free: [{ id: "palm", share: 1, motions: [
      { type: "turn", axis: palm, point, least: -180, most: 180 }] }] } })!;
    const poses = [0, 1, 2.4].map((filmSecond) => world(move(stated, { filmSecond }), "leftHand"));
    const held: Vector = Rigid.preparePoint({ position: hand.position, rotation })(point);
    const normal: Vector = Q.rotateVector(rotation, palm);
    for (const posed of poses) {
      const off: number = V.distance(Rigid.preparePoint(posed)(point), held);
      assert.ok(off <= Film.FILM_REFINEMENT, `The held point is ${off} m off.`);
      assert.ok(V.dot(Q.rotateVector(posed.rotation, palm), normal) > Math.cos(Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD));
      assert.ok(Q.angle(posed.rotation, poses[0]!.rotation) <= Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD);
      assert.ok(Q.angle(posed.rotation, rotation) > 30 * Q.DEG2RAD);
    }
    const eased = move(stated, { filmSecond: 1 });
    assert.deepEqual(eased.limbs.flatMap(limbFindings), []);
    assert.ok(turned(eased) < forced / 2, `${turned(eased)}, ${forced}`);
  });

  it("brings the shoulder nearer where the arm is to stay bent", () => {
    const stated = asked(near);
    const long = (subject: Reader.ISubject): number =>
      V.distance(world(subject, "leftHand").position, world(subject, "leftUpperArm").position);
    const span: number = long(stated) - 0.05;
    const posed = solveRead(() => stated, { terms: { span, free: [], on: null } })!(stated, { filmSecond: 2 });
    assert.ok(long(posed) <= span + Film.FILM_REFINEMENT, `${long(posed)}`);
    assert.deepEqual(posed.limbs.flatMap(limbFindings), []);
  });

  it("keeps a goal that jumps on either side of its jump, with little of the jump in the trunk", () => {
    const next: Vector = V.add(far, { x: 0, y: 0.02, z: 0 });
    const read = ({ filmSecond, side }: Reader.IInstant): Reader.ISubject =>
      asked(filmSecond < 2 || (filmSecond === 2 && side === "left") ? far : next);
    const move = solveRead(read, { events: [2] })!;
    assert.ok(move);
    const [before, after] = (["left", "right"] as const).map((side) => {
      const instant = { filmSecond: 2, side };
      return move(read(instant), instant);
    }) as [Reader.ISubject, Reader.ISubject];
    assert.ok(V.distance(world(before, "leftHand").position, place(far)) <= Film.FILM_REFINEMENT);
    assert.ok(V.distance(world(after, "leftHand").position, place(next)) <= Film.FILM_REFINEMENT);
    const jump: number = V.distance(world(before, "chest").position, world(after, "chest").position);
    assert.ok(jump < 0.01, `${jump}`);
  });

  it("asks a limb that travels in joint angles for no place", () => {
    const stated = accompanied(far);
    const move = solveRead(() => stated, { loose: "rightArm" })!;
    assert.ok(move);
    const [reaching, travelling] = move(stated, { filmSecond: 1 }).limbs as [Reader.ILimb, Reader.ILimb];
    assert.ok(reaching.positionErrorMetres <= Film.FILM_REFINEMENT);
    assert.ok(V.distance(travelling.actual.position, stated.limbs[1]!.actual.position) > Film.FILM_REFINEMENT);
    assert.deepEqual(limbFindings(travelling), []);
  });

  it("adds a layer to the trunk and the fingers while the feet and a grip stay where they are", () => {
    const stated = asked(near);
    const added: prepareAdditions.IOutput = { times: [0, 4], at: (second) => {
      const swell: number = Math.sin(second * Math.PI / 4) ** 2;
      return { pelvis: { x: 0.015 * swell, y: -0.01 * swell, z: 0 }, joints: new Map([
        ["chest", { flexion: 8 * swell, abduction: 0, twist: 0 }],
        ["leftIndexProximal", { flexion: 5 * swell, abduction: 0, twist: 0 }]] as const) };
    } };
    const move = solveRead(() => stated, { added })!;
    assert.ok(move);
    const posed = move(stated, { filmSecond: 2 });
    assert.deepEqual(posed.limbs.flatMap(limbFindings), []);
    const turned: number = Q.angle(world(posed, "chest").rotation, world(stated, "chest").rotation) / Q.DEG2RAD;
    assert.ok(turned > 5 && turned < 11, `${turned}`);
    for (const bone of ["leftFoot", "rightFoot", "leftHand"] as const)
      assert.ok(V.distance(world(posed, bone).position, world(stated, bone).position) <= Film.FILM_REFINEMENT, bone);
    assert.equal(posed.motion!.pose.joints.find(({ bone }) => bone === "leftIndexProximal")!.flexion, 5);
  });

  it("draws the chest back from a hand that is asked for a place inside it", () => {
    const CHEST: Vector = { x: 0, y: 0.1, z: 0 };
    const ball = (radius: number, position: Vector) =>
      ({ kind: "sphere", id: "ball", material: "flesh", transform: { position, rotation: Q.identity() }, radius });
    const segments = { ...SEGMENTS, segments: SEGMENTS.segments.map((item) => ({ ...item,
      shapes: item.bone === "chest" ? [ball(0.13, CHEST)] : item.bone === "leftHand" ? [ball(0.04, { x: 0, y: 0, z: 0 })] : [] })),
    } as unknown as IAutoMovieModelProducts.IHumanSegments;
    const apart = (subject: Reader.ISubject): number =>
      V.distance(world(subject, "leftHand").position, Rigid.preparePoint(world(subject, "chest"))(CHEST)) - 0.17;
    const inside: Vector = { x: 0, y: 1.3, z: 0.15 };
    const stated = asked(inside);
    assert.ok(apart(stated) < -Film.FILM_SELF, `${apart(stated)}`);
    const move = solve(() => inside, { ...MATERIAL, segments })!;
    assert.ok(move);
    const posed = move(stated, { filmSecond: 2 });
    assert.ok(apart(posed) > -Film.FILM_SELF, `${apart(posed)}`);
    assert.deepEqual(posed.limbs.flatMap(limbFindings), []);
  });

  it("carries an elbow across a jump of the reference that no event names", () => {
    const bends = [{ x: 0.5, y: 0.6, z: -0.2 }, { x: 0.6, y: 1.3, z: 0 }] as const;
    const read = ({ filmSecond }: Reader.IInstant): Reader.ISubject => asked(near, bends[filmSecond < 2.013 ? 0 : 1]);
    const elbow = (subject: Reader.ISubject): Vector => world(subject, "leftLowerArm").position;
    const instants = [{ filmSecond: 2.013 - 1e-6 }, { filmSecond: 2.013 + 1e-6 }] as const;
    const parted = (subjects: readonly Reader.ISubject[]): number => V.distance(elbow(subjects[0]!), elbow(subjects[1]!));
    assert.ok(parted(instants.map(read)) > 0.05);
    const move = solveRead(read)!;
    assert.ok(move);
    const posed = instants.map((instant) => move(read(instant), instant));
    assert.ok(parted(posed) < Film.FILM_SITE, `${parted(posed)}`);
    for (const subject of posed) assert.deepEqual(subject.limbs.flatMap(limbFindings), []);
  });

  it("leans into a quick reach no faster than the feet can hold", () => {
    const at = (second: number): Vector => V.prepareLerp(near, far)(Math.min(1, Math.max(0, (second - 1) / 0.4)));
    const move = solve(at)!;
    assert.ok(move);
    const posed = (filmSecond: number): Vector => centre(move(asked(at(filmSecond)), { filmSecond }));
    for (let frame: number = 1; frame < 95; ++frame) {
      const before = posed(frame / 24 - 0.001), after = posed(frame / 24 + 0.001);
      const { x, z } = V.addScaled(after, V.subtract(after, before), Math.sqrt(after.y / 9.80665) / 0.002);
      assert.ok(Math.abs(x) <= 0.127 && z >= -0.063 && z <= 0.193, `${frame}: ${x}, ${z}`);
    }
  });

  it("brings a part that no limb ends at to its pin on planted feet", () => {
    const stated: Reader.ISubject = { ...asked(near), limbs: [] };
    const head: Frame = world(stated, "head");
    const place: Vector = V.add(head.position, { x: 0, y: -0.03, z: 0 });
    const pin: IBodyPin = { performer: "a", action: "stand", bone: "head", start: 0, end: 4,
      local: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
      at: () => ({ position: place, rotation: null, reach: "exact", terms: null }) };
    const posed = solveRead(() => stated, { pins: [pin] })!(stated, { filmSecond: 1.7 });
    assert.ok(V.distance(world(posed, "head").position, place) <= Film.FILM_REFINEMENT);
    for (const foot of ["leftFoot", "rightFoot"] as const)
      assert.ok(V.distance(world(posed, foot).position, world(stated, foot).position) <= Film.FILM_REFINEMENT);
  });

  it("moves two bodies together where one holds on to the other", () => {
    // They stand face to face. The hand of the first belongs on the hanging hand of the second.
    const turn: Frame = { position: { x: 0.1, y: 0, z: 0.75 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180) };
    const other: Reader.ISubject = { ...asked(near), id: "b", root: Rigid.prepareCompose(ROOT)(turn), limbs: [],
      motion: { pose: STAND, expression: null }, bones: resolve(STAND) };
    const above: Vector = V.add(world(other, "rightHand").position, { x: 0, y: 0.04, z: 0 });
    const first: Reader.ISubject = asked(Rigid.prepareLocalPoint(ROOT)(above));
    assert.ok(first.limbs.flatMap(limbFindings).length);
    const member = (id: string, subject: Reader.ISubject, terms: IBodyTerms | null): IBodyMember => ({
      id, rig: RIG, contacts: CONTACTS.map((contact) => ({ ...contact, performer: id })), added: null,
      supports: { terms: [], pins: [], unbalanced: [], loads: [] }, material: () => MATERIAL, loose: () => false,
      terms: (limb) => limb === "leftArm" ? terms : null, read: () => subject });
    const { movers } = prepareBodyFit({ interval: { start: 0, end: 4 }, events: [], members: [
      member("a", first, { free: [], span: null, on: { performer: "b", bone: "rightHand" } }), member("b", other, null)] });
    const [reaching, carrying] = [first, other].map((subject, i) => movers[i]!(subject, { filmSecond: 1.3 })) as
      [ReturnType<NonNullable<typeof movers[0]>>, ReturnType<NonNullable<typeof movers[0]>>];
    assert.deepEqual(reaching.subject.limbs.flatMap(limbFindings), []);
    // The place is fixed to the hand that carries it, wherever that hand has gone.
    const seen = Rigid.prepareLocalPoint(world(other, "rightHand"))(above);
    const taken: Vector = Rigid.preparePoint(world(carrying.subject, "rightHand"))(seen);
    assert.ok(V.distance(world(reaching.subject, "leftHand").position, taken) <= Film.FILM_REFINEMENT);
    assert.ok(V.distance(taken, above) > 0.01, `${V.distance(taken, above)}`);
    assert.deepEqual([...reaching.missed, ...carrying.missed], []);
  });

  /** Two bodies that only stand, the second at a place in the frame of the first. */
  function pair(turn: Frame, second: Partial<IBodyMember>, first: Partial<IBodyMember> = {}, ties: readonly IWearTie[] = []) {
    const standing = (id: string, root: Frame): Reader.ISubject => ({ ...asked(near), id, root, limbs: [],
      motion: { pose: STAND, expression: null }, bones: resolve(STAND) });
    const subjects = [standing("a", ROOT), standing("b", Rigid.prepareCompose(ROOT)(turn))] as const;
    const members = subjects.map((subject, i): IBodyMember => ({ id: subject.id, rig: RIG, added: null,
      contacts: CONTACTS.map((contact) => ({ ...contact, performer: subject.id })),
      supports: { terms: [], pins: [], unbalanced: [], loads: [] }, material: () => MATERIAL, loose: () => false,
      terms: () => null, read: () => subject, ...i ? second : first }));
    const { movers } = prepareBodyFit({ interval: { start: 0, end: 4 }, events: [], members, ties });
    return { subjects, shown: subjects.map((subject, i) => {
      const shown = movers[i]?.(subject, { filmSecond: 1.3 });
      assert.deepEqual(shown?.missed ?? [], []);
      return shown?.subject ?? subject;
    }) as [Reader.ISubject, Reader.ISubject] };
  }
  const FACING: Rotation = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180);

  it("makes two bodies give way where they would pass through each other", () => {
    const CHEST: Vector = { x: 0, y: 0.1, z: 0 };
    const segments = { ...SEGMENTS, segments: SEGMENTS.segments.map((item) => ({ ...item, shapes: item.bone === "chest"
      ? [{ kind: "sphere", id: "ball", material: "flesh", transform: { position: CHEST, rotation: Q.identity() }, radius: 0.13 }] : [] })),
    } as unknown as IAutoMovieModelProducts.IHumanSegments;
    const material = () => ({ ...MATERIAL, segments });
    const { subjects, shown } = pair({ position: { x: 0, y: 0, z: 0.21 }, rotation: FACING }, { material }, { material });
    const middle = (subject: Reader.ISubject): Vector => Rigid.preparePoint(world(subject, "chest"))(CHEST);
    const overlap = ([one, two]: readonly [Reader.ISubject, Reader.ISubject]): number => 0.26 - V.distance(middle(one), middle(two));
    assert.ok(overlap(subjects) > 0.04, `${overlap(subjects)}`);
    assert.ok(overlap(shown) <= Film.FILM_SELF, `${overlap(shown)}`);
    // Neither of them stands still while the other leaves.
    for (const i of [0, 1] as const) assert.ok(V.distance(middle(shown[i]), middle(subjects[i])) > 0.005);
  });

  it("leaves a slack tie alone and brings both ends of a stretched one within its length", () => {
    const turn: Frame = { position: { x: 0, y: 0, z: 0.9 }, rotation: FACING };
    const end = (performer: string): IWearTie.IEnd => ({ performer, bone: "chest", local: { x: 0, y: 0, z: 0 } });
    const long = ([one, two]: readonly [Reader.ISubject, Reader.ISubject]): number =>
      V.distance(world(one, "chest").position, world(two, "chest").position);
    const tie: IWearTie = { prop: "sash", from: end("a"), to: end("b"), length: 1, start: 0, end: 4 };
    const slack = pair(turn, {}, {}, [tie]);
    assert.deepEqual(slack.shown, slack.subjects);
    const taut = pair(turn, {}, {}, [{ ...tie, length: 0.84 }]);
    assert.ok(long(taut.subjects) > 0.89);
    assert.ok(long(taut.shown) <= 0.84 + Film.FILM_REFINEMENT, `${long(taut.shown)}`);
  });

  it("balances a bearer for the weight of the body that it bears as well", () => {
    // The other stands 0.45 m behind and rests 35 kg on the bearer, so the common centre
    // is 0.15 m behind that of the bearer alone. The heels end 60 mm behind the ankles.
    const load = { performer: "b", mass: 35, start: 0, end: 4 };
    const { subjects, shown } = pair({ position: { x: 0, y: 0, z: -0.45 }, rotation: Q.identity() },
      { contacts: [], supports: { terms: [], pins: [], unbalanced: [load], loads: [] } },
      { supports: { terms: [], pins: [], unbalanced: [], loads: [load] } });
    const common = ([one, two]: readonly [Reader.ISubject, Reader.ISubject]): number =>
      (centre(one).z * 70 + centre(two).z * 35) / 105;
    assert.ok(common(subjects) < -0.1, `${common(subjects)}`);
    assert.ok(common(shown) >= -0.0595, `${common(shown)}`);
    for (const foot of ["leftFoot", "rightFoot"] as const)
      assert.ok(V.distance(world(shown[0], foot).position, world(subjects[0], foot).position) <= Film.FILM_REFINEMENT);
  });

  it("leans the body against a force by its moment over the weight, before the force acts already", () => {
    const stated: Reader.ISubject = { ...asked(near), limbs: [] };
    // 40 N back at 1.1 m over the floor turn the 70 kg as 64 mm of lean would.
    const newtons: Vector = Q.rotateVector(ROOT.rotation, { x: 0, y: 0, z: -40 });
    const total: number = SEGMENTS.segments.reduce((sum, { mass }) => sum + mass, 0);
    const whole: number = 40 * 1.1 / (total * 9.80665);
    const force = { start: 1, acts: 2, end: 4, at: () => ({ newtons, point: place({ x: 0, y: 1.1, z: 0.4 }) }),
      share: (second: number) => Math.min(1, second - 1) };
    const { movers: [mover], refusals } = prepareBodyFit({ interval: { start: 0, end: 4 }, events: [1, 2], members: [{ id: "a", rig: RIG,
      contacts: CONTACTS, supports: { terms: [], pins: [], unbalanced: [], loads: [force] }, added: null, material: () => MATERIAL,
      loose: () => false, terms: () => null, read: () => stated }] });
    assert.deepEqual(refusals, []);
    const leant = (filmSecond: number): Vector => V.subtract(centre(mover!(stated, { filmSecond }).subject), centre(stated));
    for (const [second, share] of [[1.5, 0.5], [2.5, 1], [3.5, 1]] as const) {
      const { x, z } = leant(second);
      // The lean is weighed against the change of the pose, not held as a limit.
      assert.ok(Math.abs(z - share * whole) < Film.FILM_SITE && Math.abs(x) < Film.FILM_SITE, `${second}: ${x}, ${z}`);
    }
    const posed = mover!(stated, { filmSecond: 3 }).subject;
    for (const foot of ["leftFoot", "rightFoot"] as const)
      assert.ok(V.distance(world(posed, foot).position, world(stated, foot).position) <= Film.FILM_REFINEMENT);
  });

  it("holds a bearer whose load sways where the audit finds it in balance", () => {
    const load = { performer: "b", mass: 35, start: 0, end: 4 };
    const standing: Reader.ISubject = { ...asked(near), limbs: [] };
    const read = [(): Reader.ISubject => standing, ({ filmSecond }: Reader.IInstant): Reader.ISubject => ({ ...standing, id: "b",
      root: Rigid.prepareCompose(ROOT)({ position: { x: 0, y: 0, z: -0.45 + 0.05 * Math.sin(Math.PI * filmSecond) }, rotation: Q.identity() }) })] as const;
    const { movers, refusals } = prepareBodyFit({ interval: { start: 0, end: 4 }, events: [], members: read.map((at, i): IBodyMember => ({
      id: i ? "b" : "a", rig: RIG, contacts: i ? [] : CONTACTS, added: null, material: () => MATERIAL, loose: () => false, terms: () => null,
      supports: { terms: [], pins: [], unbalanced: i ? [load] : [], loads: i ? [] : [load] }, read: at })) });
    assert.deepEqual(refusals, []);
    const show = (filmSecond: number): readonly Reader.ISubject[] =>
      read.map((at, i) => movers[i]?.(at({ filmSecond }), { filmSecond }).subject ?? at({ filmSecond }));
    const common = ([one, two]: readonly Reader.ISubject[]): Vector =>
      Rigid.preparePoint(ROOT)(V.scale(V.addScaled(V.scale(centre(one!), 70), centre(two!), 35), 1 / 105));
    const FLOOR: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
    for (let frame: number = 1; frame < 95; ++frame) {
      const shown = show(frame / 24);
      const velocity: Vector = V.scale(V.subtract(common(show(frame / 24 + 0.001)), common(show(frame / 24 - 0.001))), 500);
      const patches = CONTACTS.map((contact) => ({ frame: FLOOR, point: undefined, local: undefined, anchor: contact.part,
        patch: bearingPoints({ contact, frame: FLOOR, point: null, sole: MATERIAL.soles[contact.part as "leftFoot" | "rightFoot"].map(
          ({ bone, local }) => Rigid.preparePoint(world(shown[0]!, bone))(local)) }) }));
      assert.equal(balanceSample(common(shown), velocity, patches), 0, `${frame}`);
    }
  });

  it("keeps the mass centre of a flying body on its path while a goal bends it", () => {
    const stated = asked(far);
    const { movers: [mover] } = prepareBodyFit({ interval: { start: 0, end: 4 }, events: [], members: [{ id: "a", rig: RIG,
      contacts: [], supports: { terms: [], pins: [], unbalanced: [], loads: [] }, added: null, material: () => MATERIAL,
      loose: () => false, terms: () => null, read: () => stated }] });
    const { subject, missed } = mover!(stated, { filmSecond: 1.3 });
    assert.deepEqual(missed, []);
    assert.ok(V.distance(world(subject, "leftHand").position, place(far)) <= Film.FILM_REFINEMENT);
    assert.ok(V.distance(centre(subject), centre(stated)) <= Film.FILM_REFINEMENT);
  });

  it("keeps every other limit where one place is out of reach, and says which oppose it", () => {
    const beyond = asked({ x: 0.2, y: 1.2, z: 2.5 });
    const { movers: [mover], refusals } = alone(() => beyond);
    const witness = refusals[0]?.witness;
    assert.match(witness?.task ?? "", /leftHand/);
    assert.ok((witness?.measured ?? 0) > 0.5, `${witness?.measured}`);
    for (const { excessDegrees } of mover!(beyond, { filmSecond: 2 }).subject.limbs.flatMap(({ limits }) => limits))
      assert.ok(excessDegrees <= Rom.ROM_TOLERANCE, `${excessDegrees}`);
  });

  /** One body on both feet through a longer motion. */
  function alone(read: (instant: Reader.IInstant) => Reader.ISubject, end: number = 4,
    solve?: Parameters<typeof prepareBodyFit>[0]["solve"]) {
    return prepareBodyFit({ solve, interval: { start: 0, end }, events: [], members: [{ id: "a", rig: RIG,
      contacts: CONTACTS.map((contact) => ({ ...contact, end })), added: null, material: () => MATERIAL,
      supports: { terms: [], pins: [], unbalanced: [], loads: [] }, loose: () => false, terms: () => null, read }] });
  }
  /** A reach that comes and goes within half a second about a time. */
  const bump = (goal: Vector, middle: number, second: number): Vector =>
    V.prepareLerp(near, goal)(Math.max(0, 1 - 4 * Math.abs(second - middle)));

  it("refuses one window that has no solution, once and without a read, and solves the others", () => {
    const beyond: Vector = { x: 0.2, y: 1.2, z: 2.5 };
    const at = (second: number): Vector => second < 6 ? bump(beyond, 2.5, second) : bump(far, 9.5, second);
    const { movers: [mover], solution, refusals } = alone(({ filmSecond }) => asked(at(filmSecond)), 12);
    // Between the two reaches lie more than the two ramps in which a change goes and comes, so the bodies rest there.
    const { times, changes } = solution!;
    const count: number = changes.length / times.length;
    assert.ok(times.some((time, i) => time > 2.75 && time < 9.25 && changes.subarray(i * count, (i + 1) * count).every((value) => value === 0)));
    assert.equal(refusals.length, 1);
    const { witness: { interval, conflicts } } = refusals[0]!;
    assert.ok(interval!.start < 2.5 && 2.5 < interval!.end && interval!.end < 9, `${interval!.end}`);
    assert.ok(conflicts?.length);
    const read = (filmSecond: number) => mover!(asked(at(filmSecond)), { filmSecond }).subject.limbs.flatMap(limbFindings);
    assert.ok(read(2.5).length);
    assert.deepEqual(read(9.5), []);
  });

  it("finds the same change in a window whether or not another one is solved beside it", () => {
    const run = (first: Vector) => {
      const at = (second: number): Vector => second < 6 ? bump(first, 2.5, second) : bump(far, 9.5, second);
      const { movers: [mover] } = alone(({ filmSecond }) => asked(at(filmSecond)), 12);
      return world(mover!(asked(at(9.5)), { filmSecond: 9.5 }).subject, "chest").position;
    };
    assert.deepEqual(run(near), run(far));
  });

  it("keeps plain data that weighs what its nodes weigh", () => {
    const { solution } = alone(({ filmSecond }) => asked(bump(far, 2.5, filmSecond)), 12);
    const { times, changes, rates } = solution!;
    assert.deepEqual(structuredClone(solution), solution);
    assert.equal(changes.length % times.length, 0);
    assert.equal(rates.length, changes.length);
    // The quiet rest of the motion adds nothing.
    assert.ok(times.every((time) => time >= 0 && time <= 6), `${times}`);
    // At most one node in every film frame of the window.
    assert.ok(times.length <= 6 * 24, `${times.length}`);
  });

  it("answers a hold that one pose keeps with one key, however long it lasts", () => {
    for (const end of [4, 12]) {
      const { solution, refusals } = alone(() => asked(far), end);
      assert.deepEqual(refusals, []);
      assert.equal(solution!.effort.solves, 1, `${end} s`);
      assert.deepEqual([...solution!.times], [0]);
    }
  });

  it("shows a known solution without any part of the search, and tells the same refusals", () => {
    const at = (second: number): Vector => second < 6 ? bump({ x: 0.2, y: 1.2, z: 2.5 }, 2.5, second) : bump(far, 9.5, second);
    let reads: number = 0;
    const read = ({ filmSecond }: Reader.IInstant): Reader.ISubject => {
      ++reads;
      return asked(at(filmSecond));
    };
    const searched = alone(read, 12);
    const stored = structuredClone(searched.solution);
    reads = 0;
    const known = alone(read, 12, () => stored);
    assert.equal(reads, 0);
    assert.deepEqual(known.refusals, searched.refusals);
    for (const filmSecond of [2.5, 6, 9.5])
      assert.deepEqual(known.movers[0]!(asked(at(filmSecond)), { filmSecond }), searched.movers[0]!(asked(at(filmSecond)), { filmSecond }));
    assert.deepEqual(alone(read, 12, () => null).movers, [null]);
  });

  it("ends an impossible reach within its steps", () => {
    const { refusals, solution } = alone(() => asked({ x: 0.2, y: 1.2, z: 2.5 }));
    assert.equal(refusals.length, 1);
    const { termination } = refusals[0]!;
    assert.ok(termination === "infeasible" || termination === "exhausted");
    const { effort: { eliminated, solves, steps, bytes } } = solution!;
    // A hundred steps for each solve, and as many again for each of the five times that a penalty may rise in one of them.
    assert.ok(steps <= 100 * solves + 500, `${steps} in ${solves}`);
    // A ceiling of the work, which stands for no time: far from every one of the 97 instants may use up its steps.
    assert.ok(eliminated <= 6664, `${eliminated} in ${solves}`);
    assert.ok(bytes < 200e6, `${bytes}`);
  });

  it("gives the same bits for the same reference", () => {
    const run = () => solve(() => far)!(asked(far), { filmSecond: 1.3 }).motion;
    assert.deepEqual(run(), run());
  });
});
