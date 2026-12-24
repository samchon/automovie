import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryInterpolationOperations as Interpolation,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieQuaternion as Quaternion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import { prepareArmPath } from "../human-action/prepareArmPath";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import type { IArmSwivelKey } from "../human-goals/IArmSwivelKey";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { goalFrame } from "../human-goals/goalFrame";
import { rotateSwivelPole } from "../human-goals/rotateSwivelPole";
import { solveArmSwivelConstraint } from "../human-goals/solveArmSwivelConstraint";
import { digitChains } from "../human-hand/digitChains";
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
  const lower: AutoMovieHumanoidBone = arm
    ? `${side}LowerArm`
    : `${side}LowerLeg`;
  const baseBone: AutoMovieHumanoidBone = arm
    ? `${side}UpperArm`
    : `${side}UpperLeg`;
  function joint(
    instant: Reader.IInstant,
  ): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> | undefined {
    const sampled = goal.effector.type === "held" && context.traceEntry
      ? context.traceEntry(performer, instant)
      : context.base(performer, instant);
    if (sampled && "success" in sampled) return sampled;
    const tip = sampled?.bones?.[Index[bone]];
    return sampled && tip
      ? {
          success: true,
          value: Rigid.prepareCompose(sampled.root)(Rigid.bone(tip)),
        }
      : undefined;
  }
  function locate(
    target: Target,
    instant: Reader.IInstant,
    base?: Reader.ISubject,
  ): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
    if (target.type === "world")
      return { success: true, value: target.transform };
    const owner = base ?? context.base(performer, instant);
    return owner
      ? goalFrame(context, target, instant, owner)
      : motionFailure(
          "motion.strike",
          "reference",
          performer,
          "the placed base at the strike instant",
          "No target frame can be resolved.",
          path,
        );
  }
  const entryRes = joint({
    filmSecond: start,
    ...(goal.effector.type === "held" ? { side: start > 0 ? "left" : "right" } : {}),
  });
  if (entryRes && !entryRes.success) return entryRes;
  const entry = entryRes?.value;
  if (!entry) return motionFailure("motion.strike", "reference", bone, "the entered end joint",
    "The delivery has no starting pose.", path);
  const entered: Frame = Rigid.prepareCompose(entry)(frame);
  const parent = Rigid.prepareParent(frame);
  const forward: Vector = { x: 0, y: 0, z: 1 };
  const up: Vector = { x: 0, y: 1, z: 0 };
  const axis = alignment === "shaft" || alignment === "axis"
    ? prepareAxisWrist(frame, entry)
    : undefined;
  // ozz-animation 744eb9d9 src/animation/runtime/ik_aim_job.cc:123-183,
  // test/animation/runtime/ik_aim_job_tests.cc:157-191. A cut turns the
  // edge into the stroke while the shaft lies along the target's +Z.
  if (
    (alignment === "edge" ||
    swing) &&
    Math.abs(direction.z) > 128 * Number.EPSILON
  )
    return motionFailure("motion.strike", "range", action, "a stroke perpendicular to the working line",
      "The cutting direction and shaft cannot share a rigid frame.", path);
  const turnLocal: Quaternion = alignment === "edge"
    ? Rotation.aimPlane(forward, up, forward, direction, 0)
    : alignment === "shaft"
      ? Rotation.shortestArcBetween(forward, direction)
      : alignment === "contact"
        ? { x: 0, y: 0, z: 1, w: 0 }
        : Q.identity();
  const impact = { filmSecond: contact, side: "left" } as const;
  const actor = plan.feint === undefined && contact <= end && goal.effector.type !== "held"
    ? context.base(performer, impact)
    : undefined;
  function landing(target: Frame): Frame {
    const placed: Frame = goal.offset
      ? Rigid.prepareCompose(target)(goal.offset)
      : target;
    const position: Vector = plan.clearance === undefined
      ? placed.position
      : V.addScaled(
          placed.position,
          Q.rotateVector(placed.rotation, up),
          plan.clearance,
        );
    // The target frame already carries its tangent. Oppose the normal
    // without replacing that tangent with a body heading.
    const pose: Frame = {
      position,
      rotation: Q.multiply(placed.rotation, turnLocal),
    };
    return axis ? Rigid.prepareCompose(axis(pose))(frame) : pose;
  }
  const target = block
    ? { success: true as const, value: block.frame }
    : plan.launch
      ? locate(goal.target, { filmSecond: start })
      : locate(goal.target, impact, actor);
  if (!target.success) return target;
  const hit: Frame = landing(target.value);
  // A two-link chain cannot span more than the sum of its measured links,
  // even with a completely free wrist or ankle. Test the material point
  // before playback, retaining the same 1 mm endpoint bound as prepareLimbFit.
  const upper = actor?.bones?.[Index[baseBone]]?.worldPosition;
  const middle = actor?.bones?.[Index[lower]]?.worldPosition;
  const tip = actor?.bones?.[Index[bone]]?.worldPosition;
  if (actor && upper && middle && tip) {
    let protraction = 0;
    if (arm && plan.brace !== undefined) {
      const collarBone: AutoMovieHumanoidBone = `${side}Shoulder`;
      const collarPos = actor.bones?.[Index[collarBone]]?.worldPosition;
      const rig = context.rigs.get(performer);
      const collarConstraint = rig?.skeleton?.bones.find((item) => item.bone === collarBone)?.constraint ??
        Range[collarBone];
      const maxFlex = collarConstraint?.flexion?.max ?? 0;
      if (collarPos && maxFlex > 0) {
        const collarLen = V.distance(collarPos, upper);
        protraction = 2 * collarLen * Math.sin(0.5 * maxFlex * Q.DEG2RAD);
      }
    }
    const reach = V.distance(upper, middle) +
      V.distance(middle, tip) +
      V.length(frame.position) +
      protraction;
    const distance = V.distance(
      Rigid.preparePoint(actor.root)(upper),
      hit.position,
    );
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
  const normal: Vector | undefined = swing
    ? V.cross(Q.rotateVector(hit.rotation, forward), drive)
    : undefined;
  if (normal && V.length(normal) <= 0)
    return motionFailure("motion.strike", "range", action, "a swing plane",
      "The leading direction is parallel to the shaft.", path);
  const arc = normal && Q.prepareAxisAngle(normal);
  const inverseHit: Quaternion | undefined = live
    ? Q.inverse(hit.rotation)
    : undefined;
  let chamber: Frame = entered;
  if (plan.windup || swing) {
    const place = plan.windup?.target &&
      locate(plan.windup.target, { filmSecond: delivery });
    if (place && !place.success) return place;
    if (swing && plan.windup?.rotation)
      return motionFailure("motion.strike", "conflict", action, "one windup orientation",
        "A swing and a joint rotation both set the windup.", path);
    // For positive swing the point leads along drive. Rotate the shaft
    // backwards from impact about shaft x drive to recover the windup.
    const rotation: Quaternion = arc && swing
      ? Q.multiply(arc(-swing), hit.rotation)
      : plan.windup?.rotation
        ? Q.multiply(plan.windup.rotation, frame.rotation)
        : !arm
          ? entered.rotation
          : hit.rotation;
    chamber =
      { position: place ? place.value.position : entered.position, rotation };
    if (delivery === start && (V.distance(entered.position, chamber.position) !== 0 ||
        Q.angle(entered.rotation, chamber.rotation) !== 0))
      return motionFailure("motion.strike", "timing", action, "time to enter the windup",
        "The entered pose differs from the requested windup.", path);
  }
  const duration: number = contact - delivery;
  const travel: number = turn - contact;
  // A short chamber can also reverse a cubic on the incoming side.
  // u = t / (t + k * (1 - t)) has derivative k at contact. Limit the normalized
  // end tangent and restore world speed via this map.
  const chord = V.subtract(hit.position, chamber.position);
  const span = V.length(chord);
  const along = V.dot(chord, drive);
  const forwardSpan = along > 0 ? Math.min(span, along) : span;
  const gain = forwardSpan <= 0
    ? 1
    : follow > 0
      ? Math.max(1, speed * duration / span / 2)
      : speed * duration > 2 * forwardSpan
        ? speed * duration / forwardSpan * 2
        : 1;
  // A stop has an incoming tangent only. A follow-through leaves contact at
  // the same material velocity in metres per second, before inverting the grip.
  const run = speed * travel;
  const ratio = follow > 0 ? run / follow / 2 : undefined;
  // Detect overflow in own speed-duration or braking-ratio products.
  if (Math3.overflowsBinary64(speed * duration) || Math3.overflowsBinary64(gain) ||
      Math3.overflowsBinary64(run) ||
      (ratio !== undefined && (ratio <= 0 || Math3.overflowsBinary64(ratio))))
    return motionFailure("motion.strike", "timing", action, "a representable, forward follow-through",
      "The requested speed and turn time cannot be represented over the stated travel.", path);
  // Reparameterize constant deceleration s = follow * u * (2 - u).
  // u = r*t/(1-t+r*t) maps [0,1] onto itself with positive derivative
  // r/(1-t+r*t)^2. Thus ds/dsecond starts at 2*follow*r/travel and
  // ends at zero, even when a cubic would reverse before the turn.
  // A defensive block arrests the blow at contact instead of passing through the guard.
  const effectiveFollow = block ? 0 : follow;
  const onward = block || ratio === undefined
    ? undefined
    : (t: number): number => {
        const scaled = ratio * t;
        const u = scaled / (1 - t + scaled);
        return follow * (u * (2 - u));
      };
  // three.js 7817146 src/math/Quaternion.js:709-760 and test/unit/src/math/Quaternion.tests.js:97-158.
  const position = V.prepareLerp(chamber.position, hit.position);
  const attitude = arc && swing
    ? (share: number): Quaternion =>
        Q.multiply(arc((share - 1) * swing), hit.rotation)
    : Q.prepareSlerp(chamber.rotation, hit.rotation);
  const finish: Frame = plan.feint === undefined
    ? {
        position: V.addScaled(hit.position, drive, effectiveFollow),
        rotation: hit.rotation,
      }
    : { position: position(plan.feint), rotation: attitude(plan.feint) };
  const brace = plan.brace === undefined
    ? undefined
    : prepareBracedHand(
        context.rigs.get(performer),
        side,
        plan.brace,
        frame.position,
        actor,
        hit.position,
        finish.position,
      );
  if (plan.brace !== undefined && (!brace || delivery <= start))
    return motionFailure("motion.strike", "range", action, "a measured arm and admitted wrist and forearm angles",
      "The hand cannot brace for this chamber.", [...path, "brace"]);
  const bracedPose = (
    instantSecond: number,
    targetPos: Vector,
    share: number,
  ): Frame | undefined => {
    if (!brace) return undefined;
    const sampleOwner = context.base(performer, {
      filmSecond: instantSecond,
      side: "left",
    });
    const sampleMiddle = sampleOwner?.bones?.[Index[lower]];
    if (!sampleOwner || !sampleMiddle) return undefined;
    const samplePole = plan.pole &&
      goalFrame(context, plan.pole, { filmSecond: instantSecond, side: "left" }, sampleOwner);
    const sampleBend = samplePole && samplePole.success
      ? samplePole.value.position
      : Rigid.preparePoint(sampleOwner.root)(sampleMiddle.worldPosition);
    const solved = brace(sampleOwner, targetPos, sampleBend, share);
    return solved?.rotation
      ? Rigid.prepareCompose({ position: solved.point, rotation: solved.rotation })(
          frame,
        )
      : undefined;
  };
  const approachTarget: Frame = bracedPose(delivery, chamber.position, 0) ??
    chamber;
  const approach = delivery > start
    ? prepareRigidPath([
        { time: start, pose: entered },
        { time: delivery, pose: approachTarget },
      ])
    : null;
  const windup = plan.windup?.target;
  const carrier = brace && windup?.type === "offset" && windup.of.type === "root" && !windup.of.entity
    ? context.base(performer, { filmSecond: delivery })?.root.position
    : undefined;
  // Detect overflow in own computed strike key frames or velocity.
  if ([entered, chamber, hit, finish].some((pose: Frame) =>
    [...Object.values(pose.position), ...Object.values(pose.rotation)].some(Math3.overflowsBinary64)) ||
      Object.values(velocity).some(Math3.overflowsBinary64))
    return motionFailure("motion.strike", "range", action, "representable strike frames and speed",
      "The stroke exceeds the available coordinate range.", path);
  const holdUntil: number = block
    ? Math.min(end, Math.max(turn, block.release))
    : turn;
  let recovery: ((second: number) => Frame) | null = null;
  if (back !== undefined && holdUntil < end) {
    const restRes = joint({ filmSecond: back, side: "left" });
    if (restRes && !restRes.success) return restRes;
    const rest = restRes?.value;
    if (!rest) return motionFailure("motion.strike", "reference", bone, "the base at recovery",
      "The terminal joint has no return pose.", path);
    const recoveryStart: Frame = bracedPose(holdUntil, finish.position, 1) ??
      finish;
    recovery = prepareRigidPath([{ time: holdUntil, pose: recoveryStart },
      { time: back, pose: Rigid.prepareCompose(rest)(frame) }]);
  }
  // Solve one shared 1D swivel angle on S^1 about the shoulder-to-wrist chord
  // across the strike's decisive keys (ozz-animation@744eb9d). When single-stage
  // Cartesian delivery exits clinical ROM or requires extreme time-warping (short
  // along-drive projection from a resting chamber), lift the arm in clinical
  // joint space to a straight-line chamber behind hit and drive straight along
  // +drive with C^1 zero-velocity handoff and exact authored contact speed.
  let swivelDegrees = 0;
  let chamberHandoff: number | undefined;
  let chamberLiftPath: ReturnType<typeof prepareArmPath> | undefined;
  let snapOrigin: Vector | undefined;
  let snapBack = 0;
  let snapGain = 1;
  let recoveryHandoff: number | undefined;
  let recoveryPath: ReturnType<typeof prepareArmPath> | undefined;
  const strikeRig = context.rigs.get(performer);
  if (
    arm &&
    !plan.pole &&
    !brace &&
    strikeRig?.skeleton &&
    strikeRig.resolve &&
    strikeRig.human
  ) {
    const sampleSwivelKey = (
      filmSecond: number,
      materialPose: Frame,
    ): IArmSwivelKey | undefined => {
      const keyInstant: Reader.IInstant = { filmSecond };
      const keyOwner = context.base(performer, keyInstant);
      if (!keyOwner?.bones) return undefined;
      const keyTip = parent(materialPose);
      return {
        instant: keyInstant,
        owner: keyOwner,
        wrist: () => ({ success: true, value: keyTip }),
        ...(filmSecond === contact && plan.feint === undefined && plan.clearance === undefined
          ? { contact: frame.position } : {}),
      };
    };
    const deliveryPoseAtU = (
      u: number,
    ): { readonly frac: number; readonly h01: number; readonly pose: Frame } => {
      const frac = (u * gain) / (1 + (gain - 1) * u);
      const [, , h01, h11] = Interpolation.cubicHermiteBasis(u, 0);
      const share = h01 * (plan.feint ?? 1);
      return {
        frac,
        h01,
        pose: {
          position: plan.feint === undefined
            ? V.addScaled(position(share), velocity, duration / gain * h11)
            : position(share),
          rotation: attitude(share),
        },
      };
    };
    const swivelKeys: IArmSwivelKey[] = [];
    for (const u of [0.5, 0.85, 0.9, 0.95]) {
      const { frac, pose: dPose } = deliveryPoseAtU(u);
      const k = sampleSwivelKey(delivery + frac * duration, dPose);
      if (k) swivelKeys.push(k);
    }
    const contactKey = sampleSwivelKey(
      contact,
      plan.feint === undefined ? hit : finish,
    );
    if (contactKey) swivelKeys.push(contactKey);
    if (effectiveFollow > 0 && turn > contact) {
      const turnKey = sampleSwivelKey(turn, finish);
      if (turnKey) swivelKeys.push(turnKey);
    }
    if (swivelKeys.length) {
      const solved = solveArmSwivelConstraint({
        rig: strikeRig,
        row,
        side,
        keys: swivelKeys,
      });
      if (solved.success) swivelDegrees = solved.value.swivelDegrees;
    }

    // Verify delivery branch continuity under the actual applied poleWeight(u)
    // across the full Hermite delivery tail so a silent analytical-to-search IK
    // branch flip or ROM gap cannot slip past Stage A.
    const limbFit = prepareLimbFit(strikeRig, limb);
    if (limbFit) {
      const skelId = strikeRig.skeleton.id;
      const clearanceLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;
      const geo = strikeRig.profile ?? strikeRig.segments ?? strikeRig.geometry;
      const armBones = new Set<string>([
        `${side}UpperArm`,
        `${side}LowerArm`,
        `${side}Hand`,
      ]);
      for (const chain of Object.values(digitChains(side))) {
        for (const b of chain) armBones.add(b);
      }
      const selfPairs = geo
        ? preparePairs(geo, null, armBones, true)
        : undefined;
      const slots = geo ? geo.segments.filter((s) => s.shapes.length)
        .map(({ bone: b }) => ({ bone: b, index: Index[b as AutoMovieHumanoidBone] })) : [];

      const turnCheck: {
        readonly owner: Reader.ISubject;
        readonly tip: Frame;
      } | undefined = effectiveFollow > 0 && turn > contact
        ? (() => {
            const turnOwner = context.base(performer, { filmSecond: turn, side: "left" });
            return turnOwner?.bones ? { owner: turnOwner, tip: parent(finish) } : undefined;
          })()
        : undefined;

      const lowerIdx = Index[lower];
      const selfDepthOf = (
        bones: NonNullable<Reader.ISubject["bones"]>,
      ): number => {
        if (!selfPairs) return 0;
        const frames = new Map<string, Frame>();
        for (const { bone: b, index } of slots) {
          const r = bones[index];
          if (r) frames.set(b, Rigid.bone(r));
        }
        return selfPairs(frames, frames)?.depth ?? 0;
      };

      const checkAnalyticalAt = (
        pt: { readonly owner: Reader.ISubject; readonly tip: Frame },
        angleDeg: number,
        maxSelf: number,
      ): boolean => {
        const basePose = pt.owner.motion?.pose ??
          { skeleton: skelId, root: null, joints: [] };
        const middle = pt.owner.bones?.[lowerIdx];
        if (!middle) return false;
        const baseBend = Rigid.preparePoint(pt.owner.root)(
          middle.worldPosition,
        );
        const bend = (angleDeg !== 0
          ? rotateSwivelPole(pt.owner, side, pt.tip.position, angleDeg)
          : undefined) ?? baseBend;
        const fitted = limbFit(
          pt.owner.root,
          basePose,
          pt.owner.bones!,
          {
            point: pt.tip.position,
            rotation: pt.tip.rotation,
            bend,
            reach: "exact",
          },
          action,
        );
        if (!fitted.success || !fitted.value) return false;
        if (
          fitted.value.observation.swivel !== 0 ||
          fitted.value.observation.branch !== 1
        )
          return false;
        const romExcess = fitted.value.observation.limits.reduce(
          (w, l) => Math.max(w, l.excessDegrees),
          0,
        );
        if (romExcess > Rom.ROM_TOLERANCE) return false;
        return selfDepthOf(fitted.value.bones) <= maxSelf;
      };

      const buildRecoveryFor = (
        phi: number,
        maxSelf: number = clearanceLimit,
      ) => {
        const baseRecovery = recovery;
        if (
          !baseRecovery ||
          back === undefined ||
          holdUntil >= end ||
          back <= holdUntil
        )
          return undefined;
        const fitCartesianAt = (
          filmSecond: number,
          pathFn: (second: number) => Frame,
          checkSelf: boolean,
        ) => {
          const sampleOwner = context.base(performer, {
            filmSecond,
            side: "left",
          });
          const sampleMid = sampleOwner?.bones?.[lowerIdx];
          if (!sampleOwner?.bones || !sampleMid) return undefined;
          const sampleTip = parent(pathFn(filmSecond));
          const sampleBase = sampleOwner.motion?.pose ??
            { skeleton: skelId, root: null, joints: [] };
          const sampleBend = (phi !== 0
            ? rotateSwivelPole(sampleOwner, side, sampleTip.position, phi)
            : undefined) ?? Rigid.preparePoint(sampleOwner.root)(sampleMid.worldPosition);
          const fitted = limbFit(
            sampleOwner.root,
            sampleBase,
            sampleOwner.bones,
            {
              point: sampleTip.position,
              rotation: sampleTip.rotation,
              bend: sampleBend,
              reach: "exact",
            },
            action,
          );
          if (!fitted.success || !fitted.value) return undefined;
          const romExcess = fitted.value.observation.limits.reduce(
            (w, l) => Math.max(w, l.excessDegrees),
            0,
          );
          if (romExcess > Rom.ROM_TOLERANCE) return undefined;
          if (checkSelf && selfDepthOf(fitted.value.bones) > maxSelf)
            return undefined;
          return fitted.value.pose;
        };
        const restOwner = context.base(performer, {
          filmSecond: back,
          side: "left",
        });
        if (!restOwner) return undefined;
        const mid = holdUntil + (back - holdUntil) / 2;
        const startFrame = baseRecovery(holdUntil);
        const clearCartesianSpan = (tHandoff: number) => {
          const span = tHandoff - holdUntil;
          const segPath = (span > 0
            ? prepareRigidPath([{ time: holdUntil, pose: startFrame }, { time: tHandoff, pose: baseRecovery(tHandoff) }])
            : null) ?? baseRecovery;
          const atHandoff = fitCartesianAt(
            tHandoff,
            segPath,
            span > Film.FILM_REFINEMENT,
          );
          if (!atHandoff) return undefined;
          if (span > Film.FILM_REFINEMENT) {
            for (const frac of [0.25, 0.5, 0.75]) {
              if (!fitCartesianAt(holdUntil + span * frac, segPath, true))
                return undefined;
            }
          }
          return atHandoff;
        };
        let handoffTime = mid;
        let handoffPose = clearCartesianSpan(mid);
        if (!handoffPose) {
          let clearT = holdUntil;
          let blockedT = mid;
          let bestPose = fitCartesianAt(holdUntil, baseRecovery, false);
          if (bestPose) {
            for (
              let iter = 0;
              iter < 8 && blockedT - clearT > Film.FILM_REFINEMENT;
              ++iter
            ) {
              const trial = (clearT + blockedT) / 2;
              const p = clearCartesianSpan(trial);
              if (p) {
                clearT = trial;
                bestPose = p;
              } else blockedT = trial;
            }
            handoffTime = clearT;
            handoffPose = bestPose;
          }
        }
        if (!handoffPose || handoffTime >= back) return undefined;
        const armPath = prepareArmPath(
          side,
          strikeRig,
          handoffTime,
          back,
          handoffPose,
          restOwner.motion?.pose,
        );
        let recoveryClear = true;
        if (selfPairs) {
          for (const frac of [0.25, 0.5, 0.75]) {
            const sampleT = handoffTime + (back - handoffTime) * frac;
            const ownerAt = context.base(performer, {
              filmSecond: sampleT,
              side: "left",
            });
            if (!ownerAt) continue;
            const baseAt = ownerAt.motion?.pose ??
              { skeleton: skelId, root: null, joints: [] };
            const step = armPath(sampleT, baseAt, ownerAt.root);
            if (selfDepthOf(step.bones) > maxSelf) {
              recoveryClear = false;
              break;
            }
          }
        }
        return { handoffTime, armPath, recoveryClear };
      };

      // Single-stage rational time-warping inflates lateral speed when the
      // chamber-to-hit chord has a tiny projection along drive. Hand off to
      // two-stage chamber-and-snap delivery whenever single-stage speed
      // exceeds the 30 m/s film joint-rate limit.
      const singleStageOverspeed: boolean = plan.feint === undefined && !plan.windup && !swing &&
        !approach && gain > 1 && duration > Film.FILM_REFINEMENT * 4 &&
        [0.25, 0.5, 0.75, 0.9].some((u: number): boolean => {
          const denom = 1 + (gain - 1) * u;
          const dudf = (denom * denom) / gain;
          const h01p = 6 * u * (1 - u);
          const h11p = u * (3 * u - 2);
          const vel = V.scale(
            V.addScaled(V.scale(chord, h01p), velocity, (duration / gain) * h11p),
            dudf / duration,
          );
          return V.length(vel) > 30;
        });

      if (singleStageOverspeed) {
        const entryOwner = context.base(performer, { filmSecond: delivery });
        const midTime = delivery + duration * 0.7;
        const snapDur = contact - midTime;
        const midOwner = context.base(performer, {
          filmSecond: midTime,
          side: "left",
        });
        const impactOwner = context.base(performer, {
          filmSecond: contact,
          side: "left",
        });
        if (entryOwner?.bones && midOwner?.bones && impactOwner?.bones) {
          const entryPose = entryOwner.motion?.pose ??
            { skeleton: skelId, root: null, joints: [] };
          const impactTip = parent(hit);
          const impactMid = impactOwner.bones[lowerIdx];
          const impactBase = impactOwner.motion?.pose ??
            { skeleton: skelId, root: null, joints: [] };
          const rawPhis: number[] = [swivelDegrees, 0];
          const impactSh = impactOwner.bones[Index[baseBone]];
          if (impactSh && impactMid) {
            const toWorld = Rigid.preparePoint(impactOwner.root);
            const shW = toWorld(impactSh.worldPosition);
            const basePoleW = toWorld(impactMid.worldPosition);
            const impFit = limbFit(
              impactOwner.root,
              impactBase,
              impactOwner.bones,
              {
                point: impactTip.position,
                rotation: impactTip.rotation,
                bend: basePoleW,
                reach: "exact",
                ...(plan.clearance === undefined ? { contact: frame.position } : {}),
              },
              action,
            );
            const solvedEl = impFit.value?.bones[lowerIdx];
            if (impFit.success && solvedEl) {
              const solvedElW = toWorld(solvedEl.worldPosition);
              const ch = V.subtract(impactTip.position, shW);
              const chLen = V.length(ch);
              if (chLen > 1e-6) {
                const ax = V.scale(ch, 1 / chLen);
                const v0 = V.subtract(basePoleW, shW);
                const p0 = V.subtract(v0, V.scale(ax, V.dot(v0, ax)));
                const v1 = V.subtract(solvedElW, shW);
                const p1 = V.subtract(v1, V.scale(ax, V.dot(v1, ax)));
                if (V.length(p0) > 1e-6 && V.length(p1) > 1e-6) {
                  const u0 = V.normalize(p0);
                  const u1 = V.normalize(p1);
                  const exactDeg = Math.atan2(V.dot(ax, V.cross(u0, u1)), V.dot(u0, u1)) /
                    Q.DEG2RAD;
                  for (const offset of [0, 5, -5, 10, -10])
                    rawPhis.push(Math3.shortestDegrees(exactDeg + offset));
                }
              }
            }
          }
          for (let deg = 5; deg <= 180; deg += 5) {
            rawPhis.push(deg);
            if (deg < 180) rawPhis.push(-deg);
          }
          // Pre-filter swivel candidates once at impact (u = 1) so chamber
          // distances only test impact-feasible analytical angles.
          const seenPhi = new Set<number>();
          const hitFeasible: { readonly phi: number; readonly selfDepth: number }[] = [];
          for (const phi of rawPhis) {
            const key = Math.round(phi * 100);
            if (seenPhi.has(key)) continue;
            seenPhi.add(key);
            if (!impactMid) continue;
            const sBend = (phi !== 0
              ? rotateSwivelPole(impactOwner, side, impactTip.position, phi)
              : undefined) ?? Rigid.preparePoint(impactOwner.root)(impactMid.worldPosition);
            const fitted = limbFit(
              impactOwner.root,
              impactBase,
              impactOwner.bones,
              {
                point: impactTip.position,
                rotation: impactTip.rotation,
                bend: sBend,
                reach: "exact",
                ...(plan.clearance === undefined ? { contact: frame.position } : {}),
              },
              action,
            );
            if (!fitted.success || !fitted.value ||
                fitted.value.observation.swivel !== 0 || fitted.value.observation.branch !== 1 ||
                fitted.value.observation.limits.some((l) => l.excessDegrees > Rom.ROM_TOLERANCE)) continue;
            const depth = selfDepthOf(fitted.value.bones);
            if (depth <= Film.FILM_SELF)
              hitFeasible.push({ phi, selfDepth: depth });
          }
          const upperLimit = (strikeRig.skeleton?.bones.find((b) => b.bone === baseBone)?.constraint ??
            Range[baseBone])?.abduction;
          const rateBones = [
            Index[bone],
            Index[`${side}LittleProximal`],
            Index[`${side}IndexDistal`],
          ] as const;
          const liftMonotone = (
            candidate: ReturnType<typeof prepareArmPath>,
            maxSelf: number,
          ): boolean => {
            const steps = Math.max(4, Math.ceil((midTime - delivery) * 24));
            const prevPos: (Vector | undefined)[] = [
              undefined,
              undefined,
              undefined,
            ];
            const prevDelta: (Vector | undefined)[] = [
              undefined,
              undefined,
              undefined,
            ];
            for (let k = 0; k <= steps; ++k) {
              const lt = k === 0
                ? delivery
                : k === steps
                  ? midTime
                  : delivery + (midTime - delivery) * (k / steps);
              const lOwner = context.base(performer, {
                filmSecond: lt,
                side: "left",
              });
              if (!lOwner) continue;
              const lBase = lOwner.motion?.pose ??
                { skeleton: skelId, root: null, joints: [] };
              const step = candidate(lt, lBase, lOwner.root);
              if (
                k > 0 &&
                k < steps &&
                selfPairs &&
                selfDepthOf(step.bones) > maxSelf
              )
                return false;
              const toWorld = Rigid.preparePoint(lOwner.root);
              for (let i = 0; i < rateBones.length; ++i) {
                const b = step.bones[rateBones[i]!];
                if (!b) continue;
                const p = toWorld(b.worldPosition);
                const pp = prevPos[i];
                if (pp) {
                  const delta = V.subtract(p, pp);
                  const pd = prevDelta[i];
                  if (pd) {
                    const dot = V.dot(pd, delta);
                    const denom = Math.max(V.length(pd), V.length(delta));
                    if (dot < 0 && denom > 0 && -dot / denom > 0.045)
                      return false;
                  }
                  prevDelta[i] = delta;
                }
                prevPos[i] = p;
              }
            }
            return true;
          };
          const tryTwoStage = (
            maxSelf: number,
            requireRecClear: boolean,
            allowBow: boolean,
          ): boolean => {
            const midBase = midOwner.motion?.pose ??
              { skeleton: skelId, root: null, joints: [] };
            const midEl = midOwner.bones?.[lowerIdx];
            if (!midEl || !impactMid) return false;
            for (const backDist of [0.16, 0.12, 0.08, 0.06, 0.04, 0.025]) {
              const cOrigin = V.addScaled(hit.position, drive, -backDist);
              const cGain = Math.max(1, speed * snapDur / (2 * backDist));
              const cTip = parent({
                position: cOrigin,
                rotation: hit.rotation,
              });
              for (const { phi, selfDepth } of hitFeasible) {
                if (selfDepth > maxSelf) continue;
                if (turnCheck && !checkAnalyticalAt(turnCheck, phi, maxSelf))
                  continue;
                let snapOk = true;
                let chamberPose: ReturnType<typeof limbFit>["value"] | undefined;
                for (const u of [0, 0.25, 0.5, 0.75]) {
                  const frac = (u * cGain) / (1 + (cGain - 1) * u);
                  const sampleT = u === 0 ? midTime : midTime + frac * snapDur;
                  const sampleOwner = u === 0
                    ? midOwner
                    : context.base(performer, {
                        filmSecond: sampleT,
                        side: "left",
                      });
                  const sampleEl = sampleOwner?.bones?.[lowerIdx];
                  if (!sampleOwner?.bones || !sampleEl) {
                    snapOk =
                    false;
                    break;
                  }
                  const [, , h01, h11] = Interpolation.cubicHermiteBasis(u, 0);
                  const sPos = u === 0
                    ? cOrigin
                    : V.addScaled(
                        cOrigin,
                        drive,
                        backDist * h01 + (speed * snapDur / cGain) * h11,
                      );
                  const sTip = u === 0
                    ? cTip
                    : parent({ position: sPos, rotation: hit.rotation });
                  const sBase = u === 0
                    ? midBase
                    : (sampleOwner.motion?.pose ?? { skeleton: skelId, root: null, joints: [] });
                  const sBend = (phi !== 0
                    ? rotateSwivelPole(sampleOwner, side, sTip.position, phi)
                    : undefined) ?? Rigid.preparePoint(sampleOwner.root)(sampleEl.worldPosition);
                  const fitted = limbFit(
                    sampleOwner.root,
                    sBase,
                    sampleOwner.bones,
                    {
                      point: sTip.position,
                      rotation: sTip.rotation,
                      bend: sBend,
                      reach: "exact",
                    },
                    action,
                  );
                  if (!fitted.success || !fitted.value ||
                      fitted.value.observation.swivel !== 0 || fitted.value.observation.branch !== 1 ||
                      fitted.value.observation.limits.some((l) => l.excessDegrees > Rom.ROM_TOLERANCE) ||
                      selfDepthOf(fitted.value.bones) > maxSelf) {
                    snapOk = false;
                    break;
                  }
                  if (u === 0) chamberPose = fitted.value;
                }
                if (!snapOk || !chamberPose) continue;
                const bows: (undefined | { readonly abduction: number })[] = allowBow
                  ? []
                  : [undefined];
                if (allowBow && upperLimit) {
                  const entryAbd = entryPose.joints.find((j) => j.bone === baseBone)?.abduction ??
                    0;
                  const chamberAbd = chamberPose.pose.joints.find((j) => j.bone === baseBone)?.abduction ??
                    0;
                  const midAbd = (entryAbd + chamberAbd) / 2;
                  for (const d of [20, 35]) {
                    if (midAbd + d <= upperLimit.max - Rom.ROM_TOLERANCE)
                      bows.push({ abduction: d });
                  }
                }
                let lift: ReturnType<typeof prepareArmPath> | undefined;
                for (const bow of bows) {
                  const candidate = prepareArmPath(
                    side,
                    strikeRig,
                    delivery,
                    midTime,
                    entryPose,
                    chamberPose.pose,
                    undefined,
                    false,
                    false,
                    false,
                    undefined,
                    bow,
                  );
                  if (liftMonotone(candidate, maxSelf)) {
                    lift =
                    candidate;
                    break;
                  }
                }
                if (!lift) continue;
                if (requireRecClear) {
                  const rec = buildRecoveryFor(phi, maxSelf);
                  if (rec && !rec.recoveryClear) continue;
                }
                swivelDegrees = phi;
                chamberHandoff = midTime;
                chamberLiftPath = lift;
                snapOrigin = cOrigin;
                snapBack = backDist;
                snapGain = cGain;
                return true;
              }
            }
            return false;
          };
          tryTwoStage(clearanceLimit, true, false) || tryTwoStage(Film.FILM_SELF, true, false)
            || tryTwoStage(clearanceLimit, true, true) || tryTwoStage(Film.FILM_SELF, true, true)
            || tryTwoStage(clearanceLimit, false, false) || tryTwoStage(Film.FILM_SELF, false, false)
            || tryTwoStage(clearanceLimit, false, true) || tryTwoStage(Film.FILM_SELF, false, true);
        }
      }

      const builtRecovery = buildRecoveryFor(swivelDegrees, clearanceLimit)
        ?? buildRecoveryFor(swivelDegrees, Film.FILM_SELF);
      if (builtRecovery && recovery) {
        if (builtRecovery.handoffTime > holdUntil) {
          const handoffFrame = recovery(builtRecovery.handoffTime);
          const startFrame = recovery(holdUntil);
          recovery = prepareRigidPath([
            { time: holdUntil, pose: startFrame },
            { time: builtRecovery.handoffTime, pose: handoffFrame },
          ]);
        }
        recoveryHandoff = builtRecovery.handoffTime;
        recoveryPath = builtRecovery.armPath;
      }
    }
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
        // ozz-animation 744eb9d src/animation/runtime/ik_two_bone_job.cc:231-279
        // and test/animation/runtime/ik_two_bone_job_tests.cc:264-338.
        // Preserve the entered bend plane unless the author supplies a pole.
        const bend = pole ? pole.value.position : Rigid.preparePoint(owner.root)(middle.worldPosition);
        let pose: Frame;
        let advance = 0;
        let poleWeight = 0;
        if (approach && t < delivery) pose = approach(t);
        else if (t < contact) {
          if (
            chamberLiftPath && chamberHandoff !== undefined && snapOrigin && strikeRig?.skeleton
          ) {
            if (t <= chamberHandoff) {
              const basePose = owner.motion?.pose ?? { skeleton: strikeRig.skeleton.id, root: null, joints: [] };
              const step = chamberLiftPath(Math.max(delivery, t), basePose, owner.root);
              return {
                success: true,
                value: { ...step.goal, fitted: { pose: step.pose, bones: step.bones } },
              };
            }
            const snapDur = contact - chamberHandoff;
            const fraction = (t - chamberHandoff) / snapDur;
            const u = fraction / (fraction + snapGain * (1 - fraction));
            const [h00, , h01, h11] = Interpolation.cubicHermiteBasis(u, 0);
            poleWeight = 1;
            const moving = live && goalFrame(context, goal.target, instant, owner);
            if (moving && !moving.success) return moving;
            const mark: Frame = moving ? landing(moving.value) : hit;
            let point: Vector = V.addScaled(snapOrigin, drive, snapBack * h01 + (speed * snapDur / snapGain) * h11);
            if (moving)
              point = V.addScaled(point, V.subtract(mark.position, hit.position), h01 * h00);
            if (carrier)
              point = V.addScaled(point, V.subtract(owner.root.position, carrier), h00);
            pose = {
              position: point,
              rotation: moving && inverseHit
                ? Q.multiply(Q.prepareSlerp(Q.identity(), Q.multiply(mark.rotation, inverseHit))(h01 * h00), hit.rotation)
                : hit.rotation,
            };
          } else {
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
            if (carrier)
              point = V.addScaled(point, V.subtract(owner.root.position, carrier), h00);
            pose = {
              position: plan.feint === undefined ? V.addScaled(point, velocity, duration / gain * h11) : point,
              rotation: moving && inverseHit
                ? Q.multiply(Q.prepareSlerp(Q.identity(), Q.multiply(mark.rotation, inverseHit))(share * h00), attitude(share))
                : attitude(share),
            };
          }
        } else if (onward && t < turn) {
          const metres = onward((t - contact) / travel);
          advance = metres / follow;
          poleWeight = 1;
          pose = { position: V.addScaled(hit.position, drive, metres), rotation: hit.rotation };
        } else if (t <= holdUntil) {
          advance = 1;
          poleWeight = 1;
          pose = finish;
        } else {
          if (
            recoveryPath && recoveryHandoff !== undefined && t > recoveryHandoff && strikeRig?.skeleton
          ) {
            const basePose = owner.motion?.pose ?? { skeleton: strikeRig.skeleton.id, root: null, joints: [] };
            const step = recoveryPath(Math.min(t, back!), basePose, owner.root);
            return {
              success: true,
              value: { ...step.goal, fitted: { pose: step.pose, bones: step.bones } },
            };
          }
          advance = 1;
          poleWeight = recoveryPath ? 1
            : Unit.smoothstep(back !== undefined && back > holdUntil
              ? Math.min(1, Math.max(0, (back - t) / (back - holdUntil))) : 1);
          pose = recovery ? recovery(t) : finish;
        }
        if (brace && delivery <= t && t <= holdUntil) {
          const goal = brace(owner, pose.position, bend, advance, poleWeight);
          return goal ? { success: true, value: { ...goal, ...(t === contact ? { contact: frame.position, touch: true } : {}) } }
            : motionFailure("motion.strike", "reach", action, "a nonsingular elbow and wrist",
              "The striking hand lacks a measurable bend plane.", path);
        }
        const tip: Frame = parent(pose);
        // Detect overflow in own parent-frame composition.
        if (
          [...Object.values(tip.position), ...Object.values(tip.rotation)].some(Math3.overflowsBinary64)
        )
          return motionFailure("motion.strike", "range", action, "a representable end-joint frame",
            "The strike exceeds the available coordinate range.", path);
        const solvedBend = pole
          ? pole.value.position
          : ((arm && swivelDegrees !== 0 && poleWeight > 0
              ? rotateSwivelPole(owner, side, tip.position, swivelDegrees * poleWeight)
              : undefined)
            ?? bend);
        return { success: true, value: {
          point: tip.position, rotation: tip.rotation, bend: solvedBend, reach: "exact",
          ...(t === contact && plan.feint === undefined && plan.clearance === undefined
            ? { contact: frame.position, touch: true } : {}),
        } };
      },
    },
  } };
}
