import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanBearing as Bearing,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { alignBearing } from "./alignBearing";

interface IPartner {
  rig: IRig;
  source: Reader.ISubject;
  row: Reader.IAction;
}

interface IHeld {
  root: Frame;
  pose: IAutoMoviePose;
  bones: IAutoMovieResolvedBones;
}

const up = { x: 0, y: 1, z: 0 };
const forward = { x: 0, y: 0, z: 1 };

/** Fit both roles against the same posed material frames before either is published. */
export function bearingPose(
  bearer: IPartner,
  borne: IPartner,
  key: Bearing.ICoupleKey,
  start: number,
  end: number,
  contacts: Reader.IContact[],
): IAutoMovieResult<{ bearer: IHeld; borne: IHeld }, IAutoMovieCompilerFinding, null> {
  const fail = (reason: string) => motionFailure("motion.bearPerson", "contact", borne.source.id,
    "measured opposing surfaces and reachable holds", reason);
  const { rests, on } = key;
  if (!rests || !on || key.ground || key.straddles || key.rise)
    return fail("This bearing requires a separate seat, floor or raised grip solution.");
  if (!bearer.rig.skeleton || !borne.rig.skeleton || !borne.rig.resolve || !bearer.source.bones)
    return fail("The participants lack articulated skeletons.");
  const first = bearer.source.motion?.pose ?? { skeleton: bearer.rig.skeleton.id, root: null, joints: [] };
  const second = borne.source.motion?.pose ?? { skeleton: borne.rig.skeleton.id, root: null, joints: [] };
  const angles = new Map(second.joints.map((j) => [j.bone, j]));
  for (const [i, side] of (["left", "right"] as const).entries()) {
    const [hip, knee, spread] = key.legs;
    angles.set(`${side}UpperLeg`, { bone: `${side}UpperLeg`, flexion: hip, abduction: spread, twist: 0 });
    angles.set(`${side}LowerLeg`, { bone: `${side}LowerLeg`, flexion: knee, abduction: 0, twist: 0 });
    const [shoulder, raise, elbow] = key.arms?.[i] ?? [0, 0, 0];
    angles.set(`${side}UpperArm`, { bone: `${side}UpperArm`, flexion: shoulder, abduction: raise, twist: 0 });
    angles.set(`${side}LowerArm`, { bone: `${side}LowerArm`, flexion: elbow, abduction: 0, twist: 0 });
  }
  const pose = { ...second, joints: [...angles.values()] };
  const skeleton = borne.rig.resolve(pose);
  const anchor = rigSite(bearer.rig, bearer.source.bones, on);
  const socket = rigSite(borne.rig, skeleton, rests);
  if (!anchor || !socket) return fail("The resting region or its receiving surface is missing.");
  const base = bearer.source.root;
  const turn = Q.prepareAxisAngle(up)(key.turn);
  const tip = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(key.pitch);
  const rotation = Q.multiply(base.rotation, Q.multiply(turn, tip));
  const center = Rigid.preparePoint(base)(anchor.position);
  const root = { rotation, position: V.subtract(center, Q.rotateVector(rotation, socket.position)) };
  const firstBody = { ...bearer, pose: first, root: base, bones: bearer.source.bones };
  const secondBody = { ...borne, pose, root, bones: skeleton };
  contacts.push({ performer: borne.source.id, action: borne.row.action, start, end, kind: "bear",
    region: rests, part: "chest", counterpart: bearer.source.id,
    support: { kind: "person", subject: bearer.source.id, type: "region", region: on } });
  function hold(
    owner: typeof firstBody, other: typeof firstBody, side: "left" | "right", region: AutoMovieHumanoidRegion,
  ) {
    const palm = side === "left" ? "palmLeft" : "palmRight";
    const station = rigSite(other.rig, other.bones, region);
    const hand = owner.rig.sites.get(palm);
    const shoulder = owner.bones[Index[`${side}UpperArm`]];
    const elbow = owner.bones[Index[`${side}LowerArm`]];
    const fit = prepareLimbFit(owner.rig, `${side}Arm`);
    if (!station || hand?.bone !== `${side}Hand` || !shoulder || !elbow || !fit)
      return fail("A palm or its partner region has no articulated carrier.");
    const target = Rigid.prepareCompose(other.root)(station);
    const normal = Q.rotateVector(target.rotation, up);
    const world = Rigid.preparePoint(owner.root);
    const reach = V.subtract(target.position, world(shoulder.worldPosition));
    const fingers = V.subtract(reach, V.scale(normal, V.dot(normal, reach)));
    const direction = V.length(fingers) ? fingers : Q.rotateVector(target.rotation, forward);
    const aligned = Rotation.aimPlane(up, forward, V.scale(normal, -1), direction, 0);
    const wrist = Rigid.prepareParent(hand.frame);
    const turn = Q.prepareAxisAngle(normal);
    let failure;
    // The station fixes the palm normal. Try the proximal projection
    // first, followed by its perpendiculars and reversed tangent.
    for (const spin of [0, 90, -90, 180]) {
      const goal = wrist({ position: target.position, rotation: Q.multiply(turn(spin), aligned) });
      const fitted = fit(owner.root, owner.pose, owner.bones, {
        point: goal.position, rotation: goal.rotation, bend: world(elbow.worldPosition),
        contact: hand.frame.position, reach: "exact",
      }, owner.row.action);
      if (!fitted.success) {
        failure ??= fitted;
        continue;
      }
      owner.pose = fitted.value.pose;
      owner.bones = fitted.value.bones;
      contacts.push({ performer: owner.source.id, action: owner.row.action, start, end,
        part: `${side}Hand`, region: palm, kind: "grip", counterpart: other.source.id,
        support: { kind: "person", subject: other.source.id, type: "region", region } });
      return undefined;
    }
    return failure && { ...failure, value: null };
  }
  for (const [i, side] of (["left", "right"] as const).entries()) {
    const cling = key.clings[i];
    if (!cling) continue;
    const refusal = hold(secondBody, firstBody, side, cling);
    if (refusal) return refusal;
  }
  for (const [i, side] of (["left", "right"] as const).entries()) {
    const grip = key.holds[i];
    if (!grip) continue;
    if (grip.grips.type !== "borne" || grip.fingers || (grip.shape && grip.shape !== "flat"))
      return fail("A linked hand seat or prescribed hand attitude needs another grip fit.");
    const refusal = hold(firstBody, secondBody, side, grip.grips.region);
    if (refusal) return refusal;
  }
  return alignBearing(firstBody, secondBody, key);
}
