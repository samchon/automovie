import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryInterpolationOperations as Interpolation,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Quaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { enteredLimbPole } from "../human-action/enteredLimbPole";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { prepareAxisWrist } from "../human-held-reach/prepareAxisWrist";
import { motionFailure } from "../motion/motionFailure";
import type { IStrikeMaterial } from "./IStrikeMaterial";
import type { IStrikePlan } from "./IStrikePlan";
import type { IStrikeTrack } from "./IStrikeTrack";
import { prepareBracedHand } from "./prepareBracedHand";
import type { prepareOfferBlocks } from "./prepareOfferBlocks";

export function strikeTrack(
  context: IGoalContext,
  row: Reader.IAction,
  plan: IStrikePlan,
  material: IStrikeMaterial,
  block?: prepareOfferBlocks.IStrikeBlock,
): IAutoMovieResult<IStrikeTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { limb, side, goal, start, delivery, contact, turn, end, back, direction, speed, follow, swing } = plan;
  const { frame, alignment } = material;
  const path: string[] = [action, limb];
  const arm: boolean = limb.endsWith("Arm");
  const bone: AutoMovieHumanoidBone = arm ? `${side}Hand` : `${side}Foot`;
  const lower: AutoMovieHumanoidBone = arm ? `${side}LowerArm` : `${side}LowerLeg`;
  function joint(instant: Reader.IInstant): Frame | undefined {
    const actor = context.base(performer, instant);
    const tip = actor?.bones?.[Index[bone]];
    return actor && tip && Rigid.prepareCompose(actor.root)(Rigid.bone(tip));
  }
  function locate(target: Target, instant: Reader.IInstant, base?: Reader.ISubject): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
    if (target.type === "world") return { success: true, value: target.transform };
    const owner = base ?? context.base(performer, instant);
    return owner ? goalFrame(context, target, instant, owner) : motionFailure("motion.strike", "reference",
      performer, "the placed base at the strike instant", "No target frame can be resolved.", path);
  }
  const entry = joint({ filmSecond: start });
  if (!entry) return motionFailure("motion.strike", "reference", bone, "the entered end joint",
    "The delivery has no starting pose.", path);
  const entered: Frame = Rigid.prepareCompose(entry)(frame);
  const parent = Rigid.prepareParent(frame);
  const forward: Vector = { x: 0, y: 0, z: 1 };
  const up: Vector = { x: 0, y: 1, z: 0 };
  const axis = alignment === "shaft" || alignment === "axis" ? prepareAxisWrist(frame, entry) : undefined;
  // ozz-animation 744eb9d9 src/animation/runtime/ik_aim_job.cc:123-183,
  // test/animation/runtime/ik_aim_job_tests.cc:157-191. A cut turns the
  // edge into the stroke while the shaft lies along the target's +Z.
  if ((alignment === "edge" || swing) && !(Math.abs(direction.z) <= 128 * Number.EPSILON))
    return motionFailure("motion.strike", "range", action, "a stroke perpendicular to the working line",
      "The cutting direction and shaft cannot share a rigid frame.", path);
  const turnLocal: Quaternion = alignment === "edge" ? Rotation.aimPlane(forward, up, forward, direction, 0)
    : alignment === "shaft" ? Rotation.shortestArcBetween(forward, direction)
    : alignment === "contact" ? { x: 0, y: 0, z: 1, w: 0 } : Q.identity();
  const entryActor = context.base(performer, { filmSecond: start });
  const impact = { filmSecond: contact, side: "left" } as const;
  const actor = plan.feint === undefined && contact <= end && goal.effector.type !== "held"
    ? context.base(performer, impact) : undefined;
  function footContactRotation(targetRotation: Quaternion): Quaternion {
    const plantarNormal = V.scale(Q.rotateVector(targetRotation, up), -1);
    const rootRot = actor?.root.rotation ?? entryActor?.root.rotation ?? Q.identity();
    const horizontal = Math.hypot(plantarNormal.x, plantarNormal.z) > Math.abs(plantarNormal.y);
    const instep = goal.effector.type === "foot" && goal.effector.point === "instep";
    const guide = horizontal ? (instep ? V.scale(up, -1) : up) : Q.rotateVector(rootRot, forward);
    const projected = V.subtract(guide, V.scale(plantarNormal, V.dot(guide, plantarNormal)));
    const tangent = V.length(projected) > 1e-6 ? V.normalize(projected)
      : V.normalize(V.subtract(Q.rotateVector(rootRot, forward),
          V.scale(plantarNormal, V.dot(Q.rotateVector(rootRot, forward), plantarNormal))));
    return Rotation.aimPlane(up, forward, plantarNormal, tangent, 0);
  }
  function landing(target: Frame): Frame {
    const placed: Frame = goal.offset ? Rigid.prepareCompose(target)(goal.offset) : target;
    const position: Vector = plan.clearance === undefined ? placed.position
      : V.addScaled(placed.position, Q.rotateVector(placed.rotation, up), plan.clearance);
    const rotation: Quaternion = !arm && alignment === "contact"
      ? footContactRotation(placed.rotation)
      : Q.multiply(placed.rotation, turnLocal);
    const pose: Frame = { position, rotation };
    return axis ? Rigid.prepareCompose(axis(pose))(frame) : pose;
  }
  const target = block ? { success: true as const, value: block.frame }
    : plan.launch ? locate(goal.target, { filmSecond: start }) : locate(goal.target, impact, actor);
  if (!target.success) return target;
  const hit: Frame = landing(target.value);
  // A two-link chain cannot span more than the sum of its measured links,
  // even with a completely free wrist or ankle. Test the material point
  // before playback, retaining the same 1 mm endpoint bound as prepareLimbFit.
  const baseBone: AutoMovieHumanoidBone = arm ? `${side}UpperArm` : `${side}UpperLeg`;
  const upper = actor?.bones?.[Index[baseBone]]?.worldPosition;
  const middle = actor?.bones?.[Index[lower]]?.worldPosition;
  const tip = actor?.bones?.[Index[bone]]?.worldPosition;
  if (actor && upper && middle && tip) {
    let protraction = 0;
    if (arm && plan.brace !== undefined) {
      const collarBone: AutoMovieHumanoidBone = `${side}Shoulder`;
      const collarPos = actor.bones?.[Index[collarBone]]?.worldPosition;
      const rig = context.rigs.get(performer);
      const collarConstraint = rig?.skeleton?.bones.find((item) => item.bone === collarBone)?.constraint ?? Range[collarBone];
      const maxFlex = collarConstraint?.flexion?.max ?? 0;
      if (collarPos && maxFlex > 0) {
        const collarLen = V.distance(collarPos, upper);
        protraction = 2 * collarLen * Math.sin(0.5 * maxFlex * Q.DEG2RAD);
      }
    }
    const reach = V.distance(upper, middle) + V.distance(middle, tip) + V.length(frame.position) + protraction;
    const distance = V.distance(Rigid.preparePoint(actor.root)(upper), hit.position);
    if (distance > reach + 0.001)
      return motionFailure("motion.strike", "reach", distance, `a landing within ${reach} metres of the joint`,
        "Even the extended limb cannot reach the landing.", [...path, arm ? "elbow" : "knee"]);
  }
  const drive: Vector = Q.rotateVector(target.value.rotation, direction);
  const velocity: Vector = V.scale(drive, speed);
  const live: boolean = goal.target.type !== "world" && goal.track !== "frozen";
  // Keep the signed arc, including turns larger than half a revolution.
  // three.js 7817146 src/math/Quaternion.js:378-389 and
  // test/unit/src/math/Quaternion.tests.js:417-438.
  const normal: Vector | undefined = swing ? V.cross(Q.rotateVector(hit.rotation, forward), drive) : undefined;
  if (normal && !(V.length(normal) > 0))
    return motionFailure("motion.strike", "range", action, "a swing plane",
      "The leading direction is parallel to the shaft.", path);
  const arc = normal && Q.prepareAxisAngle(normal);
  const inverseHit: Quaternion | undefined = live ? Q.inverse(hit.rotation) : undefined;
  let chamber: Frame = entered;
  if (plan.windup || swing) {
    const place = plan.windup?.target && locate(plan.windup.target, { filmSecond: delivery });
    if (place && !place.success) return place;
    if (swing && plan.windup?.rotation)
      return motionFailure("motion.strike", "conflict", action, "one windup orientation",
        "A swing and a joint rotation both set the windup.", path);
    // For positive swing the point leads along drive. Rotate the shaft
    // backwards from impact about shaft x drive to recover the windup.
    const rotation: Quaternion = arc && swing
      ? Q.multiply(arc(-swing), hit.rotation)
      : plan.windup?.rotation ? Q.multiply(plan.windup.rotation, frame.rotation)
      : !arm ? entered.rotation : hit.rotation;
    chamber = { position: place ? place.value.position : entered.position, rotation };
    if (delivery === start && (V.distance(entered.position, chamber.position) !== 0 ||
        Q.angle(entered.rotation, chamber.rotation) !== 0))
      return motionFailure("motion.strike", "timing", action, "time to enter the windup",
        "The entered pose differs from the requested windup.", path);
  }
  const duration: number = contact - delivery;
  const travel: number = turn - contact;
  // A short chamber can also reverse a cubic on the incoming side.
  // u=t/(t+k*(1-t)) has derivative k at contact. Limit the normalized
  // end tangent to twice the chord and restore world speed via this map.
  const span = V.distance(chamber.position, hit.position);
  const along = V.dot(V.subtract(hit.position, chamber.position), drive);
  const forwardSpan = along > 0 ? Math.min(span, along) : span;
  const gain = forwardSpan <= 0 ? 1
    : plan.braking === "rational" ? Math.max(1, speed * duration / span / 2)
    : speed * duration > 2 * forwardSpan ? speed * duration / forwardSpan * 2 : 1;
  // Drake a09e1934 common/trajectories/piecewise_polynomial.cc:942-977,
  // test/piecewise_polynomial_generation_test.cc:469-497. Match the two
  // material velocities in metres per second, before inverting the grip.
  // A stop has an incoming tangent only. On positive follow the derivative
  // has Bernstein controls speed, 3 * follow / travel - speed, 0.
  const run = speed * travel;
  const ratio = travel > 0 && plan.braking === "rational" ? run / follow / 2 : undefined;
  if (!(speed * duration < Infinity && gain < Infinity && run < Infinity &&
      (ratio === undefined ? run <= 3 * follow : ratio > 0 && ratio < Infinity)))
    return motionFailure("motion.strike", "timing", action, "a representable, forward follow-through",
      "The requested speed and turn time would overshoot the stated travel.", path);
  // Reparameterize constant deceleration s = follow * u * (2 - u).
  // u = r*t/(1-t+r*t) maps [0,1] onto itself with positive derivative
  // r/(1-t+r*t)^2. Thus ds/dsecond starts at 2*follow*r/travel and
  // ends at zero, even when a cubic would reverse before the turn.
  // A defensive block arrests the blow at contact instead of passing through the guard.
  const effectiveFollow = block ? 0 : follow;
  const onward = block ? undefined
    : ratio !== undefined ? (t: number): number => {
        const scaled = ratio * t;
        const u = scaled / (1 - t + scaled);
        return follow * (u * (2 - u));
      }
    : travel > 0 ? Math3.prepareCubicHermiteValue(0, speed, follow, 0, travel) : undefined;
  // three.js 7817146 src/math/Quaternion.js:709-760 and test/unit/src/math/Quaternion.tests.js:97-158.
  const position = V.prepareLerp(chamber.position, hit.position);
  const attitude = arc && swing
    ? (share: number): Quaternion => Q.multiply(arc((share - 1) * swing), hit.rotation)
    : Q.prepareSlerp(chamber.rotation, hit.rotation);
  const finish: Frame = plan.feint === undefined
    ? { position: V.addScaled(hit.position, drive, effectiveFollow), rotation: hit.rotation }
    : { position: position(plan.feint), rotation: attitude(plan.feint) };
  const brace = plan.brace === undefined ? undefined : prepareBracedHand(
    context.rigs.get(performer), side, plan.brace, frame.position, actor, hit.position, finish.position);
  if (plan.brace !== undefined && (!brace || delivery <= start))
    return motionFailure("motion.strike", "range", action, "a measured arm and admitted wrist and forearm angles",
      "The hand cannot brace for this chamber.", [...path, "brace"]);
  const bracedPose = (instantSecond: number, targetPos: Vector, share: number): Frame | undefined => {
    if (!brace) return undefined;
    const sampleOwner = context.base(performer, { filmSecond: instantSecond, side: "left" });
    const sampleMiddle = sampleOwner?.bones?.[Index[lower]];
    if (!sampleOwner || !sampleMiddle) return undefined;
    const samplePole = plan.pole && goalFrame(context, plan.pole, { filmSecond: instantSecond, side: "left" }, sampleOwner);
    const sampleBend = samplePole && samplePole.success
      ? samplePole.value.position
      : Rigid.preparePoint(sampleOwner.root)(sampleMiddle.worldPosition);
    const solved = brace(sampleOwner, targetPos, sampleBend, share);
    return solved?.rotation
      ? Rigid.prepareCompose({ position: solved.point, rotation: solved.rotation })(frame)
      : undefined;
  };
  const approachTarget: Frame = bracedPose(delivery, chamber.position, 0) ?? chamber;
  const approach = delivery > start ? prepareRigidPath([
    { time: start, pose: entered }, { time: delivery, pose: approachTarget },
  ]) : null;
  const autoBrace = plan.brace === undefined && goal.effector.type === "hand"
    ? prepareBracedHand(context.rigs.get(performer), side, { flexion: 0, twist: 0 }, frame.position, actor, hit.position, finish.position)
    : undefined;
  const fistPronate = autoBrace !== undefined && goal.effector.type === "hand" && goal.effector.surface === "fist";
  const lowerTwistMin = context.rigs.get(performer)?.skeleton?.bones
    .find((item) => item.bone === lower)?.constraint?.twist?.min ?? Range[lower]?.twist?.min ?? 0;
  const pronateDegrees = lowerTwistMin < 0 ? Math.max(lowerTwistMin, -90) : 0;
  const strikeOwner = actor ?? context.base(performer, { filmSecond: start });
  const strikeUpper = strikeOwner?.bones?.[Index[baseBone]]?.worldPosition;
  const strikeMiddle = strikeOwner?.bones?.[Index[lower]]?.worldPosition;
  const strikeUpperLen = strikeUpper && strikeMiddle ? V.distance(strikeUpper, strikeMiddle) : 0;
  const strikePole = autoBrace && !plan.pole && strikeOwner && strikeUpper && strikeUpperLen > 0
    ? V.add(
        V.scale(V.add(Rigid.preparePoint(strikeOwner.root)(strikeUpper), hit.position), 0.5),
        Q.rotateVector(strikeOwner.root.rotation, {
          x: (side === "left" ? 1 : -1) * strikeUpperLen * 0.75,
          y: -strikeUpperLen * 0.5,
          z: 0,
        }),
      )
    : undefined;
  const windup = plan.windup?.target;
  const carrier = brace && windup?.type === "offset" && windup.of.type === "root" && !windup.of.entity
    ? context.base(performer, { filmSecond: delivery })?.root.position : undefined;
  if (![entered, chamber, hit, finish].every((pose: Frame) =>
    [...Object.values(pose.position), ...Object.values(pose.rotation)].every(Number.isFinite)) ||
      !Object.values(velocity).every(Number.isFinite))
    return motionFailure("motion.strike", "range", action, "representable strike frames and speed",
      "The stroke exceeds the available coordinate range.", path);
  const holdUntil: number = block ? Math.min(end, Math.max(turn, block.release)) : turn;
  let recovery: ((second: number) => Frame) | null = null;
  if (back !== undefined && holdUntil < end) {
    const rest = joint({ filmSecond: back, side: "left" });
    if (!rest) return motionFailure("motion.strike", "reference", bone, "the base at recovery",
      "The terminal joint has no return pose.", path);
    const recoveryStart: Frame = bracedPose(holdUntil, finish.position, 1) ?? finish;
    recovery = prepareRigidPath([{ time: holdUntil, pose: recoveryStart },
      { time: back, pose: Rigid.prepareCompose(rest)(frame) }]);
  }
  return { success: true, value: {
    point: { bone, side, effector: goal.effector, frame, axis: alignment === "shaft" ? "z" : "y", velocity },
    track: {
      performer, action, limb, start, end,
      bearing: !!brace,
      freeArm: brace ? { guard: true, collar: true, arrival: delivery, release: holdUntil,
        base: (instant) => context.base(performer, instant) } : undefined,
      held: goal.effector.type === "held" ? goal.effector.prop : undefined,
      at(instant, owner) {
        const t: number = instant.filmSecond;
        if (t < start || t > end) return { success: true, value: null };
        const middle = owner.bones?.[Index[lower]];
        if (!middle) return motionFailure("motion.strike", "reference", lower, "the posed middle joint",
          "The strike has no bend plane.", path);
        const pole = plan.pole && goalFrame(context, plan.pole, instant, owner);
        if (pole && !pole.success) return pole;
        const enteredBend: Vector = Rigid.preparePoint(owner.root)(middle.worldPosition);
        const enteredPole: Vector = enteredLimbPole(owner, limb) ?? enteredBend;
        let bend: Vector = pole ? pole.value.position : enteredBend;
        let pose: Frame;
        let advance = 0;
        let poleWeight = 0;
        if (approach && t < delivery) pose = approach(t);
        else if (t < contact) {
          const moving = live && goalFrame(context, goal.target, instant, owner);
          if (moving && !moving.success) return moving;
          const mark: Frame = moving ? landing(moving.value) : hit;
          const fraction = (t - delivery) / duration;
          const u = fraction / (fraction + gain * (1 - fraction));
          const [h00, , h01, h11] = Interpolation.cubicHermiteBasis(u, 0);
          poleWeight = h01;
          const share: number = h01 * (plan.feint ?? 1);
          // Release the live displacement with the Hermite start weight.
          // Its value and derivative vanish at impact, so the carrier's
          // speed cannot add to the requested world contact velocity.
          let point: Vector = moving
            ? V.addScaled(position(share), V.subtract(mark.position, hit.position), share * h00)
            : position(share);
          if (carrier) point = V.addScaled(point, V.subtract(owner.root.position, carrier), h00);
          pose = {
            position: plan.feint === undefined ? V.addScaled(point, velocity, duration / gain * h11) : point,
            rotation: moving && inverseHit
              ? Q.multiply(Q.prepareSlerp(Q.identity(), Q.multiply(mark.rotation, inverseHit))(share * h00), attitude(share))
              : attitude(share),
          };
        } else if (onward && t < turn) {
          const metres = onward((t - contact) / travel);
          advance = metres / follow;
          poleWeight = 1;
          pose = { position: V.addScaled(hit.position, drive, metres), rotation: hit.rotation };
        } else if (t < holdUntil) {
          advance = 1;
          poleWeight = 1;
          pose = finish;
        } else {
          advance = 1;
          const w = back !== undefined && back > holdUntil
            ? Math.min(1, Math.max(0, (back - t) / (back - holdUntil))) : 1;
          poleWeight = w * w * (3 - 2 * w);
          pose = recovery ? recovery(t) : finish;
        }
        if (strikePole) bend = V.prepareLerp(enteredPole, strikePole)(poleWeight);
        else if (!arm && !plan.pole) {
          const hipBone = owner.bones?.[Index[baseBone]];
          if (hipBone) {
            const hipPos = Rigid.preparePoint(owner.root)(hipBone.worldPosition);
            const thighLen = V.distance(hipPos, enteredBend);
            const tipPos = parent(pose).position;
            const ray = V.subtract(tipPos, hipPos);
            const rayLen = V.length(ray);
            const rayUnit = rayLen > 1e-6 ? V.scale(ray, 1 / rayLen) : { x: 0, y: -1, z: 0 };
            const fwd = Q.rotateVector(owner.root.rotation, forward);
            const kneeGuide = V.add(up, fwd);
            const perp = V.subtract(kneeGuide, V.scale(rayUnit, V.dot(kneeGuide, rayUnit)));
            const kneeDir = V.length(perp) > 1e-6 ? V.normalize(perp) : fwd;
            const kneePole = V.addScaled(V.scale(V.add(hipPos, tipPos), 0.5), kneeDir, 0.5 * thighLen);
            const w = approach && t < delivery
              ? Math.min(1, Math.max(0, (t - start) / (delivery - start)))
              : t <= holdUntil ? 1
              : back !== undefined && back > holdUntil
                ? Math.min(1, Math.max(0, (back - t) / (back - holdUntil))) : 1;
            const sw = w * w * (3 - 2 * w);
            bend = V.prepareLerp(enteredPole, kneePole)(sw);
          }
        }
        if (brace && delivery <= t && t <= holdUntil) {
          const goal = brace(owner, pose.position, bend, advance, undefined, poleWeight);
          return goal ? { success: true, value: { ...goal, ...(t === contact ? { contact: frame.position, touch: true } : {}) } }
            : motionFailure("motion.strike", "reach", action, "a nonsingular elbow and wrist",
              "The striking hand lacks a measurable bend plane.", path);
        }
        if (autoBrace) {
          const twistAngle = fistPronate ? pronateDegrees * poleWeight * (plan.feint ?? 1) : undefined;
          const goal = autoBrace(owner, pose.position, bend, advance, twistAngle);
          return goal ? { success: true, value: { ...goal, ...(t === contact && plan.feint === undefined &&
            plan.clearance === undefined ? { contact: frame.position, touch: true } : {}) } }
            : motionFailure("motion.strike", "reach", action, "a nonsingular elbow and wrist",
              "The striking hand lacks a measurable bend plane.", path);
        }
        const tip: Frame = parent(pose);
        if (![...Object.values(tip.position), ...Object.values(tip.rotation)].every(Number.isFinite))
          return motionFailure("motion.strike", "range", action, "a representable end-joint frame",
            "The strike exceeds the available coordinate range.", path);
        return { success: true, value: {
          point: tip.position, rotation: tip.rotation, bend, reach: "exact",
          ...(t === contact && plan.feint === undefined && plan.clearance === undefined
            ? { contact: frame.position, touch: true } : {}),
        } };
      },
    },
  } };
}
