import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionHumanPartOf,
  IAutoMovieMotionHumanReachGoalStage as Stage,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { prepareAgainst } from "../human-against/resolveAgainst";
import { heldMaterial } from "../human-held-reach/heldMaterial";
import { prepareAxisWrist } from "../human-held-reach/prepareAxisWrist";
import { selectAxisWrist } from "../human-held-reach/selectAxisWrist";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import { goalFrame } from "./goalFrame";
import { behindHead } from "./behindHead";
import { handSite } from "./handSite";
import type { IGoalContext } from "./IGoalContext";
import type { IHandStage } from "./IHandStage";
import type { MeetingFrames } from "./MeetingFrames";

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
  pointing = false,
  repeat?: IAutoMovieMotionHumanPartOf["props"],
  shaftNormal?: Frame["position"],
): IAutoMovieResult<IHandStage, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { effector, target, offset, tolerance, track, delay } = stage.goal;
  const alignment = stage.goal.align ?? (target.type === "site" ? "contact" : "frame");
  let material: Frame;
  let swing: ((frame: Frame) => Frame) | undefined;
  if (effector.type === "held") {
    const resolved = heldMaterial(context, row, side, stage, departure, Math.min(end, row.interval.end));
    if (!resolved.success) return resolved;
    material = resolved.value;
    if (effector.axis && effector.axis.edge === undefined) {
      if (!enteredWrist) {
        const actor = context.base(performer, { filmSecond: departure, side: departure > 0 ? "left" : "right" });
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
    const site = context.rigs.get(performer)?.sites.get(name);
    if (pointing && effector.surface === "indexTip" && site?.bone === `${side}IndexDistal`) {
      // The pointing keys hold the index rigid from arrival through release.
      // Bind once in the posed wrist frame, before the arm is fitted.
      const bones = context.base(performer, { filmSecond: start })?.bones;
      const wrist = bones?.[Index[`${side}Hand`]];
      const tip = bones?.[Index[site.bone]];
      if (!wrist || !tip) return motionFailure("motion.reach", "reference", name,
        "the posed wrist and distal index", "The pointing chain is missing.", [action, stage.start]);
      material = Rigid.prepareRelative(Rigid.bone(wrist))(Rigid.prepareCompose(Rigid.bone(tip))(site.frame));
    } else if (!site || site.bone !== `${side}Hand`)
      return motionFailure("motion.reach", "reference", name, "a measured wrist-relative hand surface",
        "The material point and axes must be bound to this hand.", [action, stage.start]);
    else material = effector.surface === "wrist"
      ? { position: { x: 0, y: 0, z: 0 }, rotation: site.frame.rotation } : site.frame;
  }
  const { approach, setback, retreat, freedom, margin } = stage.goal;
  const position = tolerance?.position;
  const bound = position?.type === "ball" && typeof position.radius === "number" ? position.radius : undefined;
  if (stage.fixedWrist || approach || setback !== undefined || retreat !== undefined || freedom || margin ||
      tolerance?.rotation || (position && bound === undefined))
    return motionFailure("motion.reach", "service", action, "an unconstrained approach and point tolerance",
      "The reach needs an insertion, rotation, freedom or body recruitment solve.", [action, stage.start]);
  if ((bound !== undefined && !(bound >= 0 && bound < Infinity)) ||
      (delay !== undefined && !(delay >= 0 && delay < Infinity)))
    return motionFailure("motion.reach", "range", action, "finite nonnegative tolerance and delay",
      "The distance or reaction time is outside its domain.", [action, stage.start]);
  const contact = material.position;
  const key = stage.touch ? "contact.touch" : "contact.point";
  let limit = bound;
  if (stage.touch || bound === undefined) for (const use of row.defaults) {
    if (use.key !== key) continue;
    const { source, unit, value } = use;
    if (source.type === "provisional" || !(source.type === "cited" ? source.citation : source.formula).trim())
      return motionFailure("motion.reach", "service", key, "a sourced material tolerance",
        "The contact precision has no applicable evidence.", [action, stage.start, key]);
    if (unit !== "m" || typeof value !== "number" || !(value >= 0 && value < Infinity))
      return motionFailure("motion.reach", "range", key, "a finite nonnegative distance in metres",
        "The registered contact precision is invalid.", [action, stage.start, key]);
    limit = limit === undefined ? value : Math.min(limit, value);
  }
  const limits = limit === undefined ? undefined : [{ contact, bound: limit }];
  const parent = Rigid.prepareParent(material);
  // Drake a09e1934 math/rigid_transform.h:760-769,809-817 and
  // math/test/rigid_transform_test.cc:446-514. W_wrist = W_surface * inverse(wrist_surface).
  function wrist(frame: Frame): Frame {
    const placed = offset ? Rigid.prepareCompose(frame)(offset) : frame;
    if (swing) return swing(placed);
    return parent(alignment === "frame" ? placed : {
      position: placed.position, rotation: Q.multiply(placed.rotation, { x: 0, y: 0, z: 1, w: 0 }),
    });
  }
  let source: Target = target;
  if (target.type === "place" && target.name === "behindHead") {
    const rig = context.rigs.get(performer);
    const local = rig && target.side === side && effector.type === "hand" &&
      (effector.surface ?? "palm") === "palm" && behindHead(rig, side, material);
    if (!local) return motionFailure("motion.reach", "reference", side, "a flat palm on a measured head",
      "No rear contact reaches the midline on this head.", [action, stage.start]);
    const relative: Frame = wrist(local);
    function posed(owner: Reader.ISubject): ReturnType<IHandStage["wrist"]> {
      const head = owner.bones?.[Index.head];
      if (!head) return motionFailure("motion.reach", "reference", performer, "a posed head",
        "The head frame is unavailable.", [action, stage.start]);
      return { success: true, value: Rigid.prepareCompose(owner.root)(
        Rigid.prepareCompose(Rigid.bone(head))(relative)) };
    }
    const frozen = track === "frozen" ? context.base(performer, { filmSecond: start }) : undefined;
    if (track === "frozen" && !frozen) return motionFailure("motion.reach", "reference", performer,
      "an opening head frame", "The frozen goal has no opening pose.", [action, stage.start]);
    const fixed = frozen && posed(frozen);
    if (fixed && !fixed.success) return fixed;
    return { success: true, value: {
      start, end, contact, limits, touch: stage.touch, fixed: fixed?.value,
      wrist: (_instant, owner) => fixed ?? posed(owner),
    } };
  }
  while (source.type === "offset" || source.type === "proportional" || source.type === "extended")
    source = source.of;
  const entity = source.type === "site" || source.type === "root" || source.type === "link"
    ? source.entity ?? performer
    : source.type === "against" && source.part === "wielded" ? source.against.performer : undefined;
  const against = target.type === "against"
    ? prepareAgainst(context, target, performer, context.locators ?? []) : undefined;
  if (against && !against.success) return against;
  const sample = against?.value ?? ((instant: Reader.IInstant, owner: Reader.ISubject) =>
    goalFrame(context, target, instant, owner));
  const live = track === "live" || (track === undefined && entity !== undefined && context.actors.has(entity));
  // A body-relative goal has its own arrival pose even when it follows
  // the torso thereafter. Never choose a roll from the first sampled time.
  if (swing && enteredWrist && !shaftNormal && target.type === "proportional" && live && start <= row.interval.end) {
    const instant = { filmSecond: start };
    const actor = context.base(performer, instant);
    const bones = actor?.bones;
    const elbow = bones?.[Index[`${side}LowerArm`]];
    const rig = context.rigs.get(performer);
    if (actor && bones && elbow && rig?.skeleton) {
      const goal = sample(instant, actor);
      if (!goal.success) return goal;
      const fit = prepareLimbFit(rig, `${side}Arm`);
      const pose = actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
      const bend = Rigid.preparePoint(actor.root)(elbow.worldPosition);
      const placed = offset ? Rigid.prepareCompose(goal.value)(offset) : goal.value;
      if (fit) swing = selectAxisWrist(material, enteredWrist, swing, placed, (w) =>
        fit(actor.root, pose, bones, { point: w.position, rotation: w.rotation, bend,
          reach: "exact", contact, limits }, action).success);
    }
  }
  let retract: ((at: Frame, time: number) => Frame) | undefined;
  if (repeat && repeat.stroke.type !== "meeting") {
    const { stroke, count, events, envelope } = repeat;
    if (stroke.type !== "between" || stroke.to.target.type !== "offset" ||
        target.type !== "site" || !live || !entity || !context.actors.has(entity) ||
        effector.type !== "hand" || offset || events !== undefined || envelope === "sine2" ||
        Object.keys(stroke.from).length !== 2 || Object.keys(stroke.to).length !== 2 ||
        JSON.stringify(stroke.from.target) !== JSON.stringify(target) ||
        JSON.stringify(stroke.to.target.of) !== JSON.stringify(target) ||
        [stroke.from.effector, stroke.to.effector, repeat.effector].some((point) =>
          point?.type !== "hand" || point.side !== side || point.surface !== effector.surface))
      return motionFailure("motion.reach", "service", stroke.type, "a live hand stroke along one material offset",
        "The stroke requires another path or effector.", [action, stage.start]);
    const { position, rotation } = stroke.to.target.transform;
    if (!Number.isSafeInteger(count) || count <= 0 || !(end > start) ||
        ![position.x, position.y, position.z].every(Number.isFinite) ||
        rotation.x !== 0 || rotation.y !== 0 || rotation.z !== 0 || Math.abs(rotation.w) !== 1)
      return motionFailure("motion.reach", "range", count, "positive cycles and a finite translation",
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
  const partner = live && entity !== undefined && entity !== performer && context.actors.has(entity);
  // A driven prop site already carries its world frame. Its release needs no
  // fitted performer and cannot depend on another arm's simultaneous fit.
  const driven = live && target.type === "site" && !target.along && target.entity !== undefined &&
    context.props.drives?.has(target.entity) ? target : undefined;
  const independent = driven && ((instant: Reader.IInstant): ReturnType<IHandStage["wrist"]> => {
    const frame = context.props.carrier?.(driven.entity!, driven.site, instant);
    return frame ? { success: true, value: wrist(frame) } : motionFailure("motion.goal", "reference",
      driven.site, "a placed carrier with the requested frame", "The goal frame is unavailable.", [driven.entity!]);
  });
  if (partner && start > departure && delay === undefined)
    return motionFailure("motion.reach", "service", entity, "a declared live approach delay",
      "No reaction draw was bound for this moving partner.", [action, stage.start]);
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
      const stop = row.instants.find((item) => item.name === repeat.end)!.filmSecond;
      const { amplitude } = repeat.stroke;
      const { share } = Sampling.prepareMinimumJerk();
      return { success: true, value: {
        start, end, contact, limits, touch: stage.touch,
        wrist({ filmSecond }) {
          if (filmSecond <= start || filmSecond >= stop) return { success: true, value: rest };
          const phase = (filmSecond - start) / (stop - start) * repeat.count;
          const fraction = phase - Math.floor(phase);
          const y = rest.position.y + amplitude * share(2 * Math.min(fraction, 1 - fraction));
          return { success: true, value: { position: { ...rest.position, y }, rotation: rest.rotation } };
        },
      } };
    }
  } else if (target.type === "world") fixed = wrist(target.transform);
  else if (!live) {
    const instant: Reader.IInstant = { filmSecond: start };
    const owner = context.base(performer, instant);
    if (!owner) return motionFailure("motion.reach", "reference", performer, "the base at arrival",
      "The frozen goal has no opening pose.", [action, stage.start]);
    const frame = sample(instant, owner);
    if (!frame.success) return frame;
    fixed = wrist(frame.value);
  }
  return { success: true, value: {
    start, end, contact, limits, touch: stage.touch, fixed, independent, material,
    wrist(instant, owner, returningStroke) {
      if (fixed) return { success: true, value: fixed };
      if (independent) return independent(instant);
      const time = partner && delay && instant.filmSecond < start
        ? { ...instant, filmSecond: instant.filmSecond - delay } : instant;
      const frame = sample(time, owner);
      const strokeTime = returningStroke ? start + (start - instant.filmSecond) : instant.filmSecond;
      return frame.success ? { success: true, value: wrist(retract ? retract(frame.value, strokeTime) : frame.value) } : frame;
    },
  } };
}
