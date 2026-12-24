import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanPartOf,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionHumanReachGoalStage as Stage,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { prepareAgainst } from "../human-against/resolveAgainst";
import { digitChains } from "../human-hand/digitChains";
import { openPalmThumb } from "../human-hand/openPalmThumb";
import { heldMaterial } from "../human-held-reach/heldMaterial";
import { prepareAxisWrist } from "../human-held-reach/prepareAxisWrist";
import { selectAxisWrist } from "../human-held-reach/selectAxisWrist";
import { surfaceSpin } from "../human-held-reach/surfaceSpin";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IHandStage } from "./IHandStage";
import type { MeetingFrames } from "./MeetingFrames";
import { goalFrame } from "./goalFrame";
import { handSite } from "./handSite";
import { limbFitViolation } from "./limbFitViolation";
import { palmSection } from "./palmSection";
import { sameAuthoringValue } from "./sameAuthoringValue";
import { solveArmSwivelConstraint } from "./solveArmSwivelConstraint";
import { solveContactSpin } from "./solveContactSpin";

export function prepareHandStage(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  side: AutoMovieHumanSide,
  stage: Stage<string>,
  start: number,
  end: number,
  departure: number,
  enteredWrist?: Frame,
  _pointing = false,
  repeat?: IAutoMovieMotionHumanPartOf["props"],
  shaftNormal?: Frame["position"],
  elbowAt?: (
    owner: Reader.ISubject,
    instant: Reader.IInstant,
  ) => Frame["position"] | undefined,
  sharedSpin?: number,
  collect?: (
    from: number,
    to: number,
    bias: number,
    violation: (angle: number) => number,
  ) => void,
  twist?: number,
  preferredSpin?: number,
): IAutoMovieResult<IHandStage, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { effector, target, offset, tolerance, track, delay } = stage.goal;
  const alignment = stage.goal.align ??
    (target.type === "site" ? "contact" : "frame");
  let material: Frame;
  let swing: ((frame: Frame) => Frame) | undefined;
  if (effector.type === "held") {
    const resolved = heldMaterial(
      context,
      row,
      side,
      stage,
      departure,
      Math.min(end, row.interval.end),
    );
    if (!resolved.success) return resolved;
    material = resolved.value;
    if (effector.axis && effector.axis.edge === undefined) {
      if (!enteredWrist) {
        const actor = context.base(performer, {
          filmSecond: departure,
          side: departure > 0 ? "left" : "right",
        });
        const bone = actor?.bones?.[Index[`${side}Hand`]];
        if (!actor || !bone) return motionFailure("motion.reach", "reference", performer,
          "the entered wrist", "The unkeyed axis requires a measured departure pose.", [action, stage.start]);
        enteredWrist = Rigid.prepareCompose(actor.root)(Rigid.bone(bone));
      }
      swing = prepareAxisWrist(material, enteredWrist, shaftNormal);
    }
  } else {
    if (effector.type !== "hand" || effector.side !== side)
      return motionFailure("motion.reach", "service", effector.type, "a surface on the reaching hand",
        "This effector requires another chain.", [action, stage.start]);
    const name = handSite(side, effector.surface);
    const rig = context.rigs.get(performer);
    const site = rig?.sites.get(name);
    const handBone: AutoMovieHumanoidBone = `${side}Hand`;
    const isDescendantOfHand = (bone: AutoMovieHumanoidBone): boolean => {
      let cur: AutoMovieHumanoidBone | null | undefined = rig?.parents.get(
        bone,
      );
      while (cur) {
        if (cur === handBone) return true;
        cur = rig?.parents.get(cur);
      }
      return bone.startsWith(side) &&
        /(Thumb|Index|Middle|Ring|Little)(Metacarpal|Proximal|Intermediate|Distal)$/.test(bone);
    };
    if (site && site.bone !== handBone && isDescendantOfHand(site.bone)) {
      // The fingers stay rigid from arrival through release.
      // Bind once in the posed wrist frame, before the arm is fitted.
      const bones = context.base(performer, { filmSecond: start })?.bones;
      const wrist = bones?.[Index[`${side}Hand`]];
      const tip = bones?.[Index[site.bone]];
      if (!wrist || !tip) return motionFailure("motion.reach", "reference", name,
        "the posed wrist and digit contact segment", "The digit chain is missing.", [action, stage.start]);
      material =
        Rigid.prepareRelative(Rigid.bone(wrist))(Rigid.prepareCompose(Rigid.bone(tip))(site.frame));
    } else if (!site || site.bone !== handBone)
      return motionFailure("motion.reach", "reference", name, "a measured wrist-relative hand surface",
        "The material point and axes must be bound to this hand.", [action, stage.start]);
    else material = effector.surface === "wrist"
      ? { position: { x: 0, y: 0, z: 0 }, rotation: site.frame.rotation } : site.frame;
  }
  const { approach, setback, retreat, margin } = stage.goal;
  const freedom = stage.goal.freedom ?? (effector.type === "held" && alignment === "contact"
    ? surfaceSpin(context.props, effector) : undefined);
  const freeSpin = freedom && ((freedom.type === "sphere" && !freedom.round) ||
    (freedom.type === "slab" && !freedom.of)) ? freedom : undefined;
  const position = tolerance?.position;
  const bound = position?.type === "ball" && typeof position.radius === "number"
    ? position.radius
    : undefined;
  if (approach || setback !== undefined || retreat !== undefined ||
      (freedom && freedom.type !== "fixed" && !freeSpin) ||
      (margin && margin.type !== "share" && margin.type !== "bend") ||
      tolerance?.rotation || (position && bound === undefined))
    return motionFailure("motion.reach", "service", action, "an unconstrained approach and point tolerance",
      "The reach needs an insertion, rotation, freedom or body recruitment solve.", [action, stage.start]);
  let spinAxis: Frame["position"] | undefined;
  let spinFrom = -180;
  let spinTo = 180;
  let spinBias = 0;
  if (freeSpin) {
    const len = V.length(freeSpin.normal);
    // Detect overflow in vector length arithmetic.
    if (len > 0 && len !== Infinity) {
      spinAxis = V.scale(freeSpin.normal, 1 / len);
    } else return motionFailure("motion.reach", "range", action, "a finite nonzero contact normal",
      "The contact freedom normal is invalid.", [action, stage.start, "freedom"]);
    if (freeSpin.type === "slab") {
      if (freeSpin.turn) {
        spinFrom = freeSpin.turn.from;
        spinTo = freeSpin.turn.to;
        if (
          spinFrom <= spinTo &&
          Math.abs(spinFrom) !== Infinity &&
          Math.abs(spinTo) !== Infinity
        ) {
          // Ordered spin turn bounds.
        } else return motionFailure("motion.reach", "range", action, "an ordered finite spin turn",
          "The slab freedom turn bounds are invalid.", [action, stage.start, "freedom"]);
      }
      if (freeSpin.bias !== undefined) {
        if (freeSpin.bias >= spinFrom && freeSpin.bias <= spinTo) {
          spinBias = freeSpin.bias;
        } else return motionFailure("motion.reach", "range", action, "a finite spin bias within bounds",
          "The slab freedom bias lies outside its turn bounds.", [action, stage.start, "freedom"]);
      } else {
        const hint = preferredSpin ?? 0;
        spinBias = Math.min(Math.max(hint, spinFrom), spinTo);
      }
    } else if (preferredSpin !== undefined) {
      spinBias = Math.min(Math.max(preferredSpin, spinFrom), spinTo);
    }
  }
  if ((bound === undefined || (bound >= 0 && bound < Infinity)) &&
      (delay === undefined || (delay >= 0 && delay < Infinity))) {
    // Valid tolerance and reaction delay.
  } else return motionFailure("motion.reach", "range", action, "finite nonnegative tolerance and delay",
    "The distance or reaction time is outside its domain.", [action, stage.start]);
  const contact = material.position;
  const key = stage.touch ? "contact.touch" : "contact.point";
  let limit = bound;
  if (stage.touch || bound === undefined) for (const use of row.defaults) {
    if (use.key !== key) continue;
    const { source, unit, value } = use;
    if (
      source.type === "provisional" ||
      !(source.type === "cited" ? source.citation : source.formula).trim()
    )
      return motionFailure("motion.reach", "service", key, "a sourced material tolerance",
        "The contact precision has no applicable evidence.", [action, stage.start, key]);
    if (
      unit === "m" &&
      typeof value === "number" &&
      value >= 0 &&
      value < Infinity
    ) {
      limit = limit === undefined ? value : Math.min(limit, value);
    } else return motionFailure("motion.reach", "range", key, "a finite nonnegative distance in metres",
      "The registered contact precision is invalid.", [action, stage.start, key]);
  }
  const limits = limit === undefined ? undefined : [{ contact, bound: limit }];
  const parent = Rigid.prepareParent(material);
  let contactRotation = { x: 0, y: 0, z: 1, w: 0 };
  const resolvedSpin = sharedSpin ?? context.solvedSpins?.get(stage);
  if (spinAxis && resolvedSpin !== undefined) {
    if (resolvedSpin >= spinFrom && resolvedSpin <= spinTo) {
      // Admitted shared spin.
    } else return motionFailure("motion.reach", "range", resolvedSpin, "a spin in the declared interval",
      "The common hand rotation exceeds the contact freedom.", [action, stage.start, "freedom"]);
  }
  let chosenSpin: number | undefined = resolvedSpin;
  let spinTurn = spinAxis && resolvedSpin !== undefined
    ? Q.prepareAxisAngle(spinAxis)(-resolvedSpin)
    : Q.identity();
  // Drake a09e1934 math/rigid_transform.h:760-769,809-817 and
  // math/test/rigid_transform_test.cc:446-514. W_wrist = W_surface * inverse(wrist_surface).
  function wrist(frame: Frame): Frame {
    const placed = offset ? Rigid.prepareCompose(frame)(offset) : frame;
    if (swing) return swing(placed);
    const oriented = alignment === "frame"
      ? {
          position: placed.position,
          rotation: spinAxis
            ? Q.multiply(placed.rotation, spinTurn)
            : placed.rotation,
        }
      : {
          position: placed.position,
          rotation: Q.multiply(
            placed.rotation,
            spinAxis ? Q.multiply(contactRotation, spinTurn) : contactRotation,
          ),
        };
    return parent(oriented);
  }
  let source: Target = target;
  if (target.type === "place" && target.name === "palmSection") {
    const rig = context.rigs.get(performer);
    const bone = target.bone;
    const local = rig && (!target.entity ||
      target.entity === performer) && target.side === side && effector.type === "hand" &&
      (effector.surface ??
        "palm") === "palm" && palmSection(rig, target, material);
    if (!local) return motionFailure("motion.reach", "reference", side, "a flat palm on a measured hull",
      "No palm contact reaches the midline on this section.", [action, stage.start]);
    const relative: Frame = wrist(local);
    function posed(owner: Reader.ISubject): ReturnType<IHandStage["wrist"]> {
      const carrier = owner.bones?.[Index[bone]];
      if (!carrier) return motionFailure("motion.reach", "reference", performer, "a posed segment",
        "The segment frame is unavailable.", [action, stage.start]);
      return {
        success: true,
        value: Rigid.prepareCompose(owner.root)(
          Rigid.prepareCompose(Rigid.bone(carrier))(relative),
        ),
      };
    }
    const frozen = track === "frozen"
      ? context.base(performer, { filmSecond: start })
      : undefined;
    if (track === "frozen" && !frozen) return motionFailure("motion.reach", "reference", performer,
      "an opening segment frame", "The frozen goal has no opening pose.", [action, stage.start]);
    const fixed = frozen && posed(frozen);
    if (fixed && !fixed.success) return fixed;
    return {
      success: true,
      value: {
        start,
        end,
        contact,
        limits,
        touch: stage.touch,
        fixed: fixed?.value,
        wrist: (_instant, owner) => fixed ?? posed(owner),
      },
    };
  }
  while (
    source.type === "offset" ||
    source.type === "proportional" ||
    source.type === "extended"
  )
    source = source.of;
  const entity = source.type === "site" || source.type === "root" || source.type === "link"
    ? (source.entity ?? performer)
    : source.type === "against" && source.part === "wielded"
      ? source.against.performer
      : undefined;
  const against = target.type === "against"
    ? prepareAgainst(context, target, performer, context.locators ?? [])
    : undefined;
  if (against && !against.success) return against;
  const sample = against?.value ?? ((
    instant: Reader.IInstant,
    owner: Reader.ISubject,
  ) =>
    goalFrame(context, target, instant, owner));
  const live = track === "live" ||
    (track === undefined &&
    entity !== undefined &&
    context.actors.has(entity));
  // A body-relative goal has its own arrival pose even when it follows
  // the torso thereafter. Never choose a roll from the first sampled time.
  if (
    swing &&
    enteredWrist &&
    !shaftNormal &&
    target.type === "proportional" &&
    live &&
    start <= row.interval.end
  ) {
    const instant = { filmSecond: start };
    const actor = context.base(performer, instant);
    const bones = actor?.bones;
    const elbow = bones?.[Index[`${side}LowerArm`]];
    const rig = context.rigs.get(performer);
    if (actor && bones && elbow && rig?.skeleton) {
      const goal = sample(instant, actor);
      if (!goal.success) return goal;
      const fit = prepareLimbFit(rig, `${side}Arm`);
      const pose = actor.motion?.pose ??
        { skeleton: rig.skeleton.id, root: null, joints: [] };
      const bend = Rigid.preparePoint(actor.root)(elbow.worldPosition);
      const placed = offset
        ? Rigid.prepareCompose(goal.value)(offset)
        : goal.value;
      if (fit) {
        const evalWrist = (w: Frame) => fit(
          actor.root,
          pose,
          bones,
          {
            point: w.position,
            rotation: w.rotation,
            bend,
            reach: "exact",
            contact,
            limits,
          },
          action,
        );
        const selected = selectAxisWrist(
          material,
          enteredWrist,
          swing,
          placed,
          (w) => evalWrist(w).success,
          (w) => limbFitViolation(evalWrist(w)),
        );
        if (!selected) return motionFailure("motion.reach", "reach", action,
          "an admissible shaft roll at arrival",
          "No roll around the free shaft satisfies the arm range at arrival.", [action, stage.start],
          { termination: "exhausted", witness: { filmSecond: start, task: `axisWrist:${side}` } });
        swing = selected;
      }
    }
  }
  // A declared sphere or slab contact freedom leaves spin about the contact
  // normal free. Choose the smallest in-ROM spin angle from the bias when no
  // multi-stage shared spin was pre-solved by prepareReach or pickup.
  if (
    spinAxis &&
    resolvedSpin === undefined &&
    !swing &&
    !repeat &&
    start <= row.interval.end
  ) {
    const rig = context.rigs.get(performer);
    const fit = rig?.skeleton && rig.human
      ? prepareLimbFit(rig, `${side}Arm`)
      : null;
    if (fit && rig?.skeleton) {
      const instants: Reader.IInstant[] = [{ filmSecond: start }];
      const stop = Math.min(end, row.interval.end);
      if (stop > start) instants.push({ filmSecond: stop, side: "left" });
      const checks: ((degrees: number) => number)[] = [];
      const turnOf = Q.prepareAxisAngle(spinAxis);
      const sweep = twist
        ? [0, twist / 2, twist].map(Q.prepareAxisAngle({ x: 0, y: 1, z: 0 }))
        : [Q.identity()];
      const partnerId = entity && entity !== performer && context.actors.has(entity)
        ? entity
        : undefined;
      const selfGeo = partnerId
        ? (rig.geometry ?? rig.segments ?? rig.profile)
        : undefined;
      const partnerRig = partnerId ? context.rigs.get(partnerId) : undefined;
      const partnerGeo = partnerRig
        ? (partnerRig.geometry ?? partnerRig.segments ?? partnerRig.profile)
        : undefined;
      const armBoneSet = selfGeo && partnerGeo
        ? new Set<string>([
            `${side}UpperArm`,
            `${side}LowerArm`,
            `${side}Hand`,
            ...Object.values(digitChains(side)).flat(),
          ])
        : undefined;
      const armSegments = selfGeo && armBoneSet
        ? selfGeo.segments.filter((s) => armBoneSet.has(s.bone))
        : undefined;
      const partnerPairs = selfGeo && partnerGeo && armSegments
        ? preparePairs({ ...selfGeo, segments: armSegments }, partnerGeo)
        : undefined;
      const clearedThumb = partnerId && effector.type === "hand" && (effector.surface ?? "palm") === "palm" &&
        alignment === "contact" ? openPalmThumb(rig, side) : undefined;
      const thumbSet = clearedThumb
        ? new Set(clearedThumb.map((j) => j.bone))
        : undefined;
      const clearanceLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;
      const coupledKeys: {
        readonly instant: Reader.IInstant;
        readonly owner: Reader.ISubject;
        readonly frame: Frame;
        readonly basePose: NonNullable<Reader.ISubject["motion"]>["pose"];
        readonly baseBones: NonNullable<Reader.ISubject["bones"]>;
        readonly partnerFrames?: Map<string, Frame>;
      }[] = [];
      let initial: Frame | undefined;
      for (const instant of instants) {
        const actor = context.base(performer, instant);
        const bones = actor?.bones;
        const elbow = bones?.[Index[`${side}LowerArm`]];
        if (!actor || !bones || !elbow) continue;
        if (!initial || live) {
          const goal = sample(instant, actor);
          if (!goal.success) return goal;
          initial = goal.value;
        }
        const frame = initial;
        const rawPose = actor.motion?.pose ??
          { skeleton: rig.skeleton.id, root: null, joints: [] };
        const pose = clearedThumb && thumbSet
          ? {
              ...rawPose,
              joints: [
                ...rawPose.joints.filter((j) => !thumbSet.has(j.bone)),
                ...clearedThumb,
              ],
            }
          : rawPose;
        const posedBones = clearedThumb && rig.resolve
          ? rig.resolve(pose)
          : bones;
        const bend = elbowAt?.(actor, instant) ??
          Rigid.preparePoint(actor.root)(elbow.worldPosition);
        let partnerFrames: Map<string, Frame> | undefined;
        if (partnerPairs && partnerId && partnerGeo) {
          const partnerActor = context.base(partnerId, instant);
          if (partnerActor?.bones) {
            const pWorld = Rigid.prepareCompose(partnerActor.root);
            partnerFrames = new Map<string, Frame>();
            for (const seg of partnerGeo.segments) {
              const b = partnerActor.bones[Index[seg.bone as AutoMovieHumanoidBone]];
              if (b) partnerFrames.set(seg.bone, pWorld(Rigid.bone(b)));
            }
          }
        }
        coupledKeys.push({
          instant,
          owner: actor,
          frame,
          basePose: pose,
          baseBones: posedBones,
          partnerFrames,
        });
        const toActorWorld = Rigid.prepareCompose(actor.root);
        for (const rotation of sweep) checks.push((degrees) => {
          spinTurn = Q.multiply(turnOf(-degrees), rotation);
          const w = wrist(frame);
          const result = fit(actor.root, pose, posedBones, { point: w.position, rotation: w.rotation, bend,
            reach: "exact", contact, limits }, action);
          const romViolation = limbFitViolation(result);
          if (
            romViolation > 0 || !result.success || !partnerPairs || !partnerFrames || !armSegments
          )
            return romViolation;
          const armFrames = new Map<string, Frame>();
          for (const seg of armSegments) {
            const b = result.value.bones[Index[seg.bone as AutoMovieHumanoidBone]];
            if (b) armFrames.set(seg.bone, toActorWorld(Rigid.bone(b)));
          }
          const depth = partnerPairs(armFrames, partnerFrames)?.depth ?? 0;
          return depth > clearanceLimit ? (depth - clearanceLimit) * 1000 : 0;
        });
      }
      const violation = (angle: number) => checks.reduce(
        (worst, check) => Math.max(worst, check(angle)),
        0,
      );
      if (collect) {
        collect(spinFrom, spinTo, spinBias, violation);
        spinTurn = turnOf(-spinBias);
      } else {
        let chosen = solveContactSpin(spinFrom, spinTo, spinBias, violation);
        if (
          chosen === undefined &&
          coupledKeys.length > 0 &&
          sweep.length === 1
        ) {
          let bestSeed = spinBias;
          let bestViol = violation(spinBias);
          const span = spinTo - spinFrom;
          const step = span > 0 ? Math.max(15, span / 12) : 30;
          for (let deg = spinFrom; deg <= spinTo + 1e-6; deg += step) {
            const clamped = Math.min(spinTo, deg);
            const v = violation(clamped);
            if (v < bestViol) {
              bestViol = v;
              bestSeed = clamped;
            }
          }
          const selfTargetBone = target.type === "site" && (!target.entity || target.entity === performer)
            ? rig.sites.get(target.site)?.bone
            : undefined;
          const skeletonId = rig.skeleton.id;
          const coupled = solveArmSwivelConstraint({
            rig,
            row,
            side,
            ...(selfTargetBone ? { contactBone: selfTargetBone } : {}),
            keys: coupledKeys.map((k) => ({
              instant: k.instant,
              owner: k.owner,
              wrist: (ext?: readonly number[]) => {
                spinTurn = turnOf(-(ext?.[0] ?? bestSeed));
                return { success: true, value: wrist(k.frame) };
              },
              contact,
              limits,
              ...(k.partnerFrames && partnerGeo
                ? { counterpart: { geometry: partnerGeo, frames: k.partnerFrames } } : {}),
            })),
            extra: {
              seed: [bestSeed],
              project: ([deg]) => [Math.max(spinFrom, Math.min(spinTo, deg!))],
              applyPose: (owner) => {
                const match = coupledKeys.find((k) => k.owner === owner);
                return match
                  ? { pose: match.basePose, bones: match.baseBones }
                  : {
                    pose: owner.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] },
                    bones: owner.bones!,
                  };
              },
            },
          });
          if (coupled.success && coupled.value.extra.length > 0) {
            chosen = coupled.value.extra[0]!;
          }
        }
        if (chosen === undefined) {
          const biasViolation = violation(spinBias);
          return motionFailure(
            "motion.reach",
            "range",
            side,
            "an admissible contact spin within arm range",
            `No spin angle in [${spinFrom}, ${spinTo}] deg fits the arm range (bias violation ${biasViolation.toFixed(3)}).`,
            [action, stage.start, "freedom"],
            {
              termination: "exhausted",
              witness: {
                filmSecond: start,
                task: `contactSpin:${side}`,
                romExcessDegrees: biasViolation,
                measured: biasViolation,
                bound: 0,
                unit: "deg",
                signedSlack: -biasViolation,
              },
            },
          );
        }
        chosenSpin = chosen;
        spinTurn = turnOf(-chosen);
      }
    }
  }
  // When a vertical surface on a held prop (e.g. a camera or phone screen)
  // meets a vertical site (e.g. noseBridge or ear) in contact alignment,
  // solve the closed-form in-plane contact rotation that keeps the prop's +Y
  // upright while strictly opposing the two surface normals.
  if (
    !swing &&
    !spinAxis &&
    alignment === "contact" &&
    effector.type === "held" &&
    effector.site !== undefined
  ) {
    const propSite = context.props.sites.get(effector.prop)?.get(effector.site);
    const instant = {
      filmSecond: start <= row.interval.end ? start : departure,
    };
    const actor = context.base(performer, instant);
    if (propSite && actor) {
      const up = { x: 0, y: 1, z: 0 };
      const propUpInSite = Q.rotateVector(Q.inverse(propSite.rotation), up);
      if (V.length(V.cross(propUpInSite, up)) > 1e-4) {
        const goal = sample(instant, actor);
        if (goal.success) {
          const placed = offset
            ? Rigid.prepareCompose(goal.value)(offset)
            : goal.value;
          const worldUpInTarget = Q.rotateVector(
            Q.inverse(placed.rotation),
            up,
          );
          if (V.length(V.cross(worldUpInTarget, up)) > 1e-4) {
            contactRotation =
              Rotation.aimPlane(up, propUpInSite, { x: 0, y: -1, z: 0 }, worldUpInTarget, 0);
          }
        }
      }
    }
  }
  // A flat-hand self-contact constrains the contact point and opposed normal,
  // leaving the hand's in-plane yaw about the surface normal free. When default
  // rotZ(180) exceeds arm ROM, search the full in-plane yaw circle via
  // solveContactSpin (and keep the lowest-violation yaw for swivel refinement).
  if (!swing && !repeat && alignment === "contact" && effector.type === "hand" &&
      ((effector.surface ??
        "palm") === "palm" ||
        effector.surface === "handBack") &&
      target.type === "site" && (!target.entity ||
        target.entity === performer) && start <= row.interval.end) {
    const instant = { filmSecond: start };
    const actor = context.base(performer, instant);
    const bones = actor?.bones;
    const elbow = bones?.[Index[`${side}LowerArm`]];
    const rig = context.rigs.get(performer);
    const fit = rig?.skeleton && rig.human
      ? prepareLimbFit(rig, `${side}Arm`)
      : null;
    if (actor && bones && elbow && rig?.skeleton && fit) {
      const goal = sample(instant, actor);
      if (goal.success) {
        const pose = actor.motion?.pose ??
          { skeleton: rig.skeleton.id, root: null, joints: [] };
        const bend = Rigid.preparePoint(actor.root)(elbow.worldPosition);
        const baseRot = { x: 0, y: 0, z: 1, w: 0 };
        const spinY = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
        const rotAt = (deg: number): Frame["rotation"] =>
          deg === 0 ? baseRot : Q.multiply(baseRot, spinY(deg));
        const selfContactBone = rig.sites.get(target.site)?.bone;
        const rawSelfGeo = rig.geometry ?? rig.segments ?? rig.profile;
        const selfArmBones = new Set<string>([
          `${side}UpperArm`,
          `${side}LowerArm`,
          `${side}Hand`,
          ...Object.values(digitChains(side)).flat(),
        ]);
        const selfGeo = rawSelfGeo && selfContactBone
          ? {
            ...rawSelfGeo,
            collisionExclusions: [
              ...(rawSelfGeo.collisionExclusions ?? []),
              { a: `${side}Hand`, b: selfContactBone, reason: "authored self-body contact" },
              ...Object.values(digitChains(side)).flat().map((b) => ({
                a: b, b: selfContactBone, reason: "authored self-body contact",
              })),
            ],
          }
          : rawSelfGeo;
        const selfPairs = selfGeo
          ? preparePairs(selfGeo, null, selfArmBones, true)
          : undefined;
        const selfSlots = selfGeo
          ? selfGeo.segments.filter((s) => s.shapes.length).map(({ bone }) => ({
              bone,
              index: Index[bone as AutoMovieHumanoidBone],
            }))
          : [];
        const selfClearLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;
        const violationAt = (deg: number): number => {
          contactRotation = rotAt(deg);
          const w = wrist(goal.value);
          const fitted = fit(
            actor.root,
            pose,
            bones,
            {
              point: w.position,
              rotation: w.rotation,
              bend,
              reach: "exact",
              contact,
              limits,
            },
            action,
          );
          const romViol = limbFitViolation(fitted);
          const fittedBones = fitted.value?.bones;
          if (!fittedBones || !selfPairs) return romViol;
          const frames = new Map<string, Frame>();
          for (const { bone, index } of selfSlots) {
            const b = fittedBones[index];
            if (b) frames.set(bone, Rigid.bone(b));
          }
          const depth = selfPairs(frames, frames)?.depth ?? 0;
          const selfViol = depth > selfClearLimit
            ? (depth - selfClearLimit) * 1000
            : 0;
          return romViol + selfViol;
        };
        if (violationAt(0) > 0) {
          const solvedDeg = solveContactSpin(-180, 180, 0, violationAt);
          if (solvedDeg !== undefined) {
            contactRotation = rotAt(solvedDeg);
          } else {
            let bestDeg = 0;
            let bestViol = Infinity;
            for (let deg = -180; deg < 180; deg += 15) {
              const v = violationAt(deg);
              if (v < bestViol) {
                bestViol = v;
                bestDeg = deg;
              }
            }
            const coupled = solveArmSwivelConstraint({
              rig,
              row,
              side,
              ...(selfContactBone ? { contactBone: selfContactBone } : {}),
              keys: [
                {
                  instant,
                  owner: actor,
                  wrist: (ext?: readonly number[]) => {
                    contactRotation = rotAt(ext?.[0] ?? bestDeg);
                    return { success: true, value: wrist(goal.value) };
                  },
                  contact,
                  limits,
                },
              ],
              extra: {
                seed: [bestDeg],
                project: ([deg]) => [Math.max(-360, Math.min(360, deg!))],
                applyPose: () => ({ pose, bones }),
              },
            });
            contactRotation =
              rotAt(coupled.success ? coupled.value.extra[0]! : bestDeg);
          }
        }
      }
    }
  }
  let retract: ((at: Frame, time: number) => Frame) | undefined;
  if (repeat && repeat.stroke.type !== "meeting") {
    const { stroke, count, events, envelope } = repeat;
    if (stroke.type !== "between" || stroke.to.target.type !== "offset" ||
        target.type !== "site" || !live || !entity || !context.actors.has(entity) ||
        effector.type !== "hand" || offset || events !== undefined || envelope === "sine2" ||
        Object.keys(stroke.from).length !== 2 || Object.keys(stroke.to).length !== 2 ||
        !sameAuthoringValue(stroke.from.target, target) ||
        !sameAuthoringValue(stroke.to.target.of, target) ||
        [stroke.from.effector, stroke.to.effector, repeat.effector].some((
          point,
        ) =>
          point?.type !== "hand" || point.side !== side || point.surface !== effector.surface))
      return motionFailure("motion.reach", "service", stroke.type, "a live hand stroke along one material offset",
        "The stroke requires another path or effector.", [action, stage.start]);
    const { position, rotation } = stroke.to.target.transform;
    if (Number.isSafeInteger(count) && count > 0 && end > start &&
        Math.abs(position.x) !== Infinity && Math.abs(position.y) !== Infinity && Math.abs(position.z) !== Infinity &&
        rotation.x === 0 && rotation.y === 0 && rotation.z === 0 && Math.abs(rotation.w) === 1) {
      // Valid repeated translation stroke.
    } else return motionFailure("motion.reach", "range", count, "positive cycles and a finite translation",
      "The repeated hand withdrawal needs a translation and an ordered window.", [action, stage.start]);
    const { share } = Sampling.prepareMinimumJerk();
    retract = (at, time) => {
      if (time <= start || time >= end) return at;
      const phase = (time - start) / (end - start) * count;
      const fraction = phase - Math.floor(phase);
      if (fraction === 0) return at;
      const weight = share(2 * Math.min(fraction, 1 - fraction));
      return Rigid.prepareCompose(at)({ position: V.scale(position, weight), rotation });
    };
  }
  const partner = live &&
    entity !== undefined &&
    entity !== performer &&
    context.actors.has(entity);
  // A driven prop site already carries its world frame. Its release needs no
  // fitted performer and cannot depend on another arm's simultaneous fit.
  const driven = live && target.type === "site" && !target.along && target.entity !== undefined &&
    context.props.drives?.has(target.entity) ? target : undefined;
  const independent = driven && ((
    instant: Reader.IInstant,
  ): ReturnType<IHandStage["wrist"]> => {
    const frame = context.props.carrier?.(driven.entity!, driven.site, instant);
    return frame ? { success: true, value: wrist(frame) } : motionFailure("motion.goal", "reference",
      driven.site, "a placed carrier with the requested frame", "The goal frame is unavailable.", [driven.entity!]);
  });
  let effectiveDelay = delay;
  if (partner && start > departure && effectiveDelay === undefined) {
    for (const use of row.defaults) {
      if (use.key !== "reach.redirectDelay") continue;
      const { source, unit, value } = use;
      if (
        source.type === "provisional" ||
        !(source.type === "cited" ? source.citation : source.formula).trim()
      )
        return motionFailure("motion.reach", "service", use.key, "a sourced live approach delay",
          "The live approach delay has no applicable evidence.", [action, stage.start, use.key]);
      if (
        unit === "s" &&
        typeof value === "number" &&
        value >= 0 &&
        value < Infinity
      ) {
        effectiveDelay = value;
      } else return motionFailure("motion.reach", "range", use.key, "a finite nonnegative delay in seconds",
        "The registered live approach delay is invalid.", [action, stage.start, use.key]);
    }
    effectiveDelay ??= 0;
  }
  let fixed: Frame | undefined;
  if (target.type === "meeting") {
    const frame = meetings.get(start)?.get(target);
    if (!frame) return motionFailure("motion.reach", "reference", target.role, "a shared contact frame",
      "The meeting has no paired placement.", [action, stage.start]);
    fixed = wrist(frame);
    if (repeat?.stroke.type === "meeting") {
      // prepareMeetings has paired the counts, amplitude and film window.
      // Translation commutes with the wrist offset. Keep the fitted axes.
      const rest = fixed;
      const stop = row.instants.find(
        (item) => item.name === repeat.end,
      )!.filmSecond;
      const { amplitude } = repeat.stroke;
      const { share } = Sampling.prepareMinimumJerk();
      return {
        success: true,
        value: {
          start,
          end,
          contact,
          limits,
          touch: stage.touch,
          wrist({ filmSecond }) {
            if (filmSecond <= start || filmSecond >= stop)
              return { success: true, value: rest };
            const phase = (filmSecond - start) / (stop - start) * repeat.count;
            const fraction = phase - Math.floor(phase);
            const y = rest.position.y + amplitude * share(2 * Math.min(fraction, 1 - fraction));
            return {
              success: true,
              value: {
                position: { ...rest.position, y },
                rotation: rest.rotation,
              },
            };
          },
        },
      };
    }
  } else if (target.type === "world") fixed = wrist(target.transform);
  else if (!live) {
    // Freeze an own-body target at departure (before any recruited lean or
    // crouch moves the performer); partner/prop targets freeze at arrival.
    const freezeAt = track === "frozen" && entity === performer
      ? departure
      : start;
    const instant: Reader.IInstant = { filmSecond: freezeAt };
    const owner = (context.traceEntry ?? context.base)(performer, instant);
    if (owner && "success" in owner) return owner;
    if (!owner) return motionFailure("motion.reach", "reference", performer, "the base at arrival",
      "The frozen goal has no opening pose.", [action, stage.start]);
    const frame = sample(instant, owner);
    if (!frame.success) return frame;
    fixed = wrist(frame.value);
  }
  return {
    success: true,
    value: {
      start,
      end,
      contact,
      limits,
      touch: stage.touch,
      fixed,
      independent,
      material,
      ...(chosenSpin !== undefined ? { solvedSpin: chosenSpin } : {}),
      wrist(instant, owner, returningStroke) {
        if (fixed) return { success: true, value: fixed };
        if (independent) return independent(instant);
        const time = partner && effectiveDelay && instant.filmSecond < start
          ? { ...instant, filmSecond: instant.filmSecond - effectiveDelay }
          : instant;
        const frame = sample(time, owner);
        const strokeTime = returningStroke
          ? start + (start - instant.filmSecond)
          : instant.filmSecond;
        return frame.success
          ? {
              success: true,
              value: wrist(
                retract ? retract(frame.value, strokeTime) : frame.value,
              ),
            }
          : frame;
      },
    },
  };
}
