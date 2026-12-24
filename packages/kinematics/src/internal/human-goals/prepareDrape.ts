import {
  AutoMovieGeometryHumanoidJointAxes as Axes,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsJointRotation as Joint,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanDefaultHumanoidRom as Range,
  AutoMovieHumanoidRestFrame as Rest,
} from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IRig } from "../performance/retainedRigs";

const up = { x: 0, y: 1, z: 0 };
const front = { x: 0, y: 0, z: 1 };

/** Bind a forearm material point to a partner's declared bearing site. */
export function prepareDrape(
  rig: IRig, side: AutoMovieHumanSide, actor: Reader.ISubject, target: Frame,
  partner?: { readonly rig: IRig; readonly actor: Reader.ISubject },
) {
  const collar = `${side}Shoulder` as const;
  const upper = `${side}UpperArm` as const;
  const lower = `${side}LowerArm` as const;
  const arm = rig.skeleton?.bones.find((item) => item.bone === upper);
  const elbow = rig.skeleton?.bones.find((item) => item.bone === lower);
  const girdle = rig.skeleton?.bones.find((item) => item.bone === collar);
  const joint = actor.bones?.[Index[collar]];
  const region = side === "left" ? "forearmLeft" : "forearmRight";
  const pad = rig.sites.get(region);
  const wrist = rig.sites.get(side === "left" ? "wristLeft" : "wristRight");
  if (!joint || !girdle || !arm || !elbow || arm.parent !== collar || elbow.parent !== upper ||
      pad?.bone !== lower || wrist?.bone !== lower || !rig.human) return;
  const a = arm.constraint ?? Range[upper];
  const b = elbow.constraint ?? Range[lower];
  const c = girdle.constraint ?? Range[collar];
  if (!a || !b?.flexion || !b.twist || !c?.flexion || !c.abduction) return;
  const collarAxes = girdle.axes ?? Axes[collar];
  const lowerAxes = elbow.axes ?? Axes[lower];
  const upperAxes = arm.axes ?? Axes[upper];
  if (!collarAxes || !lowerAxes || !upperAxes) return;
  const lift = Joint.prepareJointToQuaternionOnBasis(collarAxes, Rest[collar]);
  const curl = Joint.prepareJointToQuaternionOnBasis(lowerAxes, Rest[lower]);
  const decode = Joint.prepareDecomposeJointRotation(upperAxes, Rest[upper], {
    bone: upper,
    constraint: a,
  });
  const scan = Rom.prepareScanJointRom(upper, a);
  const contact = pad.frame.position;
  const normal = Q.rotateVector(pad.frame.rotation, up);
  const length2 = V.dot(elbow.rest.translation, elbow.rest.translation) +
    V.dot(contact, contact);
  const parent = Rigid.bone(joint);
  const wristOffset = V.subtract(wrist.frame.position, contact);
  const tangent = V.normalize(wristOffset);
  const flex = b.flexion;
  const local = Rigid.prepareRelative(actor.root)(target);

  function elbowPlane(twist: number) {
    const turn = (flexion: number) => Q.multiply(
      elbow!.rest.rotation,
      curl({ flexion, abduction: 0, twist }),
    );
    const dot = (angle: number) => V.dot(
      elbow!.rest.translation,
      Q.rotateVector(turn(angle), contact),
    );
    // Rodrigues' rotation formula makes the squared reach a single sinusoid
    // of elbow flexion. Three samples recover its constant, cosine and sine
    // coefficients, including a material offset outside the hinge plane.
    const x = dot(0), opposite = dot(180);
    const bias = (x + opposite) / 2;
    const cosine = (x - opposite) / 2;
    const sine = dot(90) - bias;
    const scale = Math.hypot(cosine, sine);
    const phase = Math.atan2(sine, cosine);
    return { turn, twist, phase, scale, bias };
  }
  function support(flexion: number, abduction: number) {
    const pose = { bone: collar, flexion, abduction, twist: 0 };
    const rotation = Q.multiply(parent.rotation, lift(pose));
    const shoulder = V.add(
      parent.position,
      Q.rotateVector(rotation, arm!.rest.translation),
    );
    return {
      pose,
      shoulder,
      inverse: Q.inverse(Q.multiply(rotation, arm!.rest.rotation)),
    };
  }
  function solve(
    base: ReturnType<typeof support>,
    bend: ReturnType<typeof elbowPlane>,
    site: Frame,
  ) {
    const direction = V.subtract(site.position, base.shoulder);
    const projection = (V.dot(direction, direction) - length2) / 2;
    if (!(bend.scale >
      0) || Math.abs(projection - bend.bias) > bend.scale)
      return;
    const angle = Math.acos((projection - bend.bias) / bend.scale);
    const flexion = (angle + bend.phase) / Q.DEG2RAD;
    if (!(flexion >= flex.min && flexion <= flex.max)) return;
    const forearm = bend.turn(flexion);
    const vector = V.add(
      elbow!.rest.translation,
      Q.rotateVector(forearm, contact),
    );
    const outward = Q.rotateVector(forearm, normal);
    const down = V.scale(Q.rotateVector(site.rotation, up), -1);
    if (
      !V.length(V.cross(direction, down)) ||
      !V.length(V.cross(vector, outward))
    )
      return;
    const axis = V.normalize(direction);
    const aim = Rotation.aimPlane(V.normalize(vector), outward, axis, down, 0);
    // The residual rotation about the exact contact ray is a one-axis
    // orthogonal Procrustes problem. Oppose the surface normals while
    // presenting the wrist forward to the helper's outer hand.
    const first = Q.rotateVector(aim, outward);
    const second = Q.rotateVector(Q.multiply(aim, forearm), tangent);
    const cosine = V.dot(first, down) - V.dot(first, axis) * V.dot(axis, down)
      + V.dot(second, front) - V.dot(second, axis) * V.dot(axis, front);
    const sine = V.dot(
      axis,
      V.add(V.cross(first, down), V.cross(second, front)),
    );
    const swivel = Q.prepareAxisAngle(axis)(
      Math.atan2(sine, cosine) / Q.DEG2RAD,
    );
    const rotation = Q.multiply(swivel, aim);
    const relative = Q.multiply(base.inverse, rotation);
    const angles = decode(relative);
    let failed = false;
    scan(
      { bone: upper, ...angles },
      (_axis, _value, excess) => {
        if (excess > Rom.ROM_TOLERANCE) failed = true;
      },
      relative,
    );
    if (failed) return;
    const lowerRotation = Q.multiply(rotation, forearm);
    const oppose = V.dot(Q.rotateVector(lowerRotation, normal), down);
    const position = V.add(
      site.position,
      Q.rotateVector(lowerRotation, wristOffset),
    );
    const forward = V.dot(
      V.normalize(V.subtract(position, site.position)),
      front,
    );
    if (!(oppose > 0 && forward > 0)) return;
    const joints: IAutoMovieJointPose[] = [
      base.pose,
      { bone: upper, ...angles },
      { bone: lower, flexion, abduction: 0, twist: bend.twist },
    ];
    return {
      score: oppose + forward,
      joints,
      wrist: {
        position,
        rotation: Q.multiply(lowerRotation, wrist!.frame.rotation),
      },
    };
  }
  // Rank discrete postures only at setup, preferring solid clearance against
  // the partner's measured torso/shoulder before maximizing normal alignment.
  // Keep the same collar and roll over the walk so small stature changes cannot flip branches.
  const leadGeo = rig.geometry ?? rig.segments ?? rig.profile;
  const partnerGeo = partner?.rig.geometry ??
    partner?.rig.segments ??
    partner?.rig.profile;
  const clearanceOf = (() => {
    if (
      !leadGeo || !partnerGeo || !partner?.actor.bones || !rig.resolve || !rig.skeleton || !actor.bones
    )
      return undefined;
    const pairCheck = preparePairs(leadGeo, partnerGeo);
    const selfCheck = preparePairs(leadGeo, null);
    const partnerFrames = new Map<string, Frame>();
    const placePartner = Rigid.prepareCompose(partner.actor.root);
    for (const seg of partnerGeo.segments) {
      if (!seg.shapes.length) continue;
      const b = partner.actor.bones[Index[seg.bone as Bone]];
      if (b) partnerFrames.set(seg.bone, placePartner(Rigid.bone(b)));
    }
    const leadSlots = leadGeo.segments.filter((s) => s.shapes.length)
      .map(({ bone }) => ({ bone, index: Index[bone as Bone] }));
    const leadArmSlots = leadSlots.filter(({ bone }) => bone.startsWith(side));
    const leadFrames = new Map<string, Frame>();
    const placeLead = Rigid.prepareCompose(actor.root);
    for (const { bone, index } of leadSlots) {
      const b = actor.bones[index];
      if (b) leadFrames.set(bone, placeLead(Rigid.bone(b)));
    }
    const basePose = actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
    const baseOther = basePose.joints.filter(({ bone }) => bone !== collar && bone !== upper && bone !== lower);
    const resolve = rig.resolve;
    return (armJoints: readonly IAutoMovieJointPose[]) => {
      const bones = resolve({ ...basePose, joints: [...baseOther, ...armJoints] });
      for (const { bone, index } of leadArmSlots) {
        const b = bones[index];
        if (b) leadFrames.set(bone, placeLead(Rigid.bone(b)));
      }
      return Math.max(pairCheck(leadFrames, partnerFrames)?.depth ?? 0, selfCheck(leadFrames, leadFrames)?.depth ?? 0);
    };
  })();
  const limit = Film.FILM_SELF - Film.FILM_REFINEMENT;
  const bends = [b.twist.min, b.twist.min / 2, 0, b.twist.max / 2, b.twist.max].map(
    elbowPlane,
  );
  let chosen: { base: ReturnType<typeof support>; bend: ReturnType<typeof elbowPlane>; depth: number; score: number } | undefined;
  for (const f of [0, c.flexion.min, c.flexion.max / 2, c.flexion.max])
    for (
      const h of
      [0, c.abduction.min / 2, c.abduction.max / 2, c.abduction.min, c.abduction.max]
    ) {
      const base = support(f, h);
      for (const bend of bends) {
        const result = solve(base, bend, local);
        if (!result) continue;
        const depth = clearanceOf ? clearanceOf(result.joints) : 0;
        const better = !chosen
          || (depth <= limit && chosen.depth > limit)
          || (depth <= limit &&
            chosen.depth <= limit &&
            result.score > chosen.score)
          || (depth > limit &&
            chosen.depth > limit &&
            (depth < chosen.depth - 1e-6 ||
            (Math.abs(depth - chosen.depth) <= 1e-6 &&
            result.score > chosen.score)));
        if (better) chosen = { base, bend, depth, score: result.score };
      }
    }
  if (!chosen) return;
  const { base, bend } = chosen;
  return (site: Frame) => solve(base, bend, site);
}
