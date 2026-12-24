import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IHold } from "../human-custody/IHold";
import { prepareDigitContact } from "../human-digit/prepareDigitContact";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { handSite } from "../human-goals/handSite";
import { prepareReach } from "../human-goals/prepareReach";
import { digitChains } from "../human-hand/digitChains";
import { handPrecision } from "../human-hand/handPrecision";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { rigSite } from "../performance/retainedRigs";
import type { IDressingPlan } from "./IDressingPlan";
import { prepareOverHead } from "./prepareOverHead";
import { prepareWearTransfer } from "./prepareWearTransfer";

export function prepareDressing(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  held?: ReadonlyMap<string, IHold>,
): IAutoMovieResult<IDressingPlan, IAutoMovieCompilerFinding, null> {
  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  const custody: Reader.ICustody[] = [...(context.custody ?? [])];
  const bearings: Map<Reader.ICustody, number> = new Map();
  const consumed: Set<IHumanAction.Part> = new Set();
  const errors: IAutoMovieCompilerFinding[] = [];
  const actions = (snapshot.timing.humans ?? []).filter(({ row }) => context.actors.has(row.performer))
    .sort((a, b) => a.row.entry - b.row.entry);
  for (const { row, parts } of actions) for (
    const [index, part] of
    parts.entries()
  ) {
    const path = [
      "performers",
      row.performer,
      "actions",
      row.action,
      "parts",
      index,
      "props",
    ];
    if (part.type === "handFasten") {
      const { fastener, side, start, time, holdEnd, end } = part.props;
      const target = fastener.type === "zip"
        ? fastener.pull[0]
        : fastener.button;
      if (!part.props.steady && target.entity && context.props.drives?.has(target.entity) &&
          (fastener.type === "zip" ||
            context.props.drives.opposite?.(target.entity, target.site))) {
        // The bound slider owns both sites. The arm follows the pull while
        // prepareHandContacts fits the two pads on the displayed wrist.
        // Custody is prepared before the general carrier reader exists.
        // A fixed drive already has its root and its complete travel track.
        const drives = context.props.drives;
        const props: IGoalContext["props"] = {
          ...context.props,
          carrier: (id, site, instant, actor) =>
            context.declarations.get(id)?.fixed
              ? drives.at(id, site, instant)
              : context.props.carrier?.(id, site, instant, actor),
        };
        const offset = selectPinchOffset(context, row, part, drives);
        const result = prepareReach({ ...context, props }, new Map(), row, {
          side,
          start,
          back: end,
          stages: [
            {
              type: "goal",
              start: time,
              end: holdEnd,
              touch: true,
              goal: {
                effector: { type: "hand", side, surface: "grip" },
                align: offset ? "frame" : "contact",
                ...(offset ? { offset } : {}),
                target,
                track: "live",
              },
            },
          ],
        });
        if (!result.success) {
          for (const error of result.errors)
            errors.push({ ...error, segments: [...path, ...error.segments] });
          continue;
        }
        arms.push(result.value);
        if (result.value.contacts.length)
          contacts.push(...result.value.contacts);
        else {
          const times = new Map(
            row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
          );
          const arrival = times.get(time);
          const stop = times.get(holdEnd);
          if (
            arrival !== undefined &&
            stop !== undefined &&
            arrival <= row.interval.end
          ) {
            contacts.push({
              performer: row.performer,
              action: row.action,
              counterpart: target.entity,
              start: arrival,
              end: Math.min(stop, row.interval.end),
              part: `${side}Hand`,
              kind: "grip",
              support: {
                kind: "prop",
                subject: target.entity,
                point: target.site,
                carries: false,
              },
            });
          }
        }
        consumed.add(part);
        continue;
      }
      errors.push(...motionFailure("motion.dressing", "service", part.props.fastener.type,
        "opposed contact surfaces and a driven fastening mechanism",
        "Rigid site frames cannot establish a pinch or change the closure.", [...path, "fastener"]).errors);
    } else if (part.type === "handSeparatingZip") {
      errors.push(...motionFailure("motion.dressing", "service", part.props.dock,
        "two bound sliders, stops and a retainer guide",
        "The pin seating and slider engagement have no measured mechanism state.", [...path, "dock"]).errors);
    } else if (part.type === "reachThread") {
      errors.push(...motionFailure("motion.dressing", "service", part.props.opening,
        "a resolved opening trajectory and clearance throughout passage",
        "The garment rim and limb passage have no material clearance certificate.", [...path, "opening"]).errors);
    } else if (part.type === "reachOverHead") {
      const result = prepareOverHead(context, row, part, custody, held);
      if (!result.success) {
        for (const error of result.errors)
          errors.push({ ...error, segments: [...path, ...error.segments] });
        continue;
      }
      const { previous, refinedFrame, pickup, worn, grip, bearing } = result.value;
      const end: number = pickup?.interval.start ?? worn.interval.start;
      custody[custody.indexOf(previous)] = {
        ...previous,
        ...(refinedFrame ? { frame: refinedFrame } : {}),
        interval: { start: previous.interval.start, end },
      };
      const prior = bearings.get(previous);
      if (prior !== undefined) contacts[prior] = { ...contacts[prior]!, end };
      if (pickup) custody.push(pickup);
      if (grip) contacts.push(grip);
      custody.push(worn);
      bearings.set(worn, contacts.length);
      contacts.push(bearing);
      arms.push(...result.value.arms);
      consumed.add(part);
    } else if (part.type === "custodyPlace" || part.type === "gripOn") {
      const target = part.type === "custodyPlace"
        ? part.props.target
        : part.props.place?.target;
      if (target?.type !== "wear") continue;
      const result = prepareWearTransfer(context, row, part, custody, held);
      if (!result.success) {
        for (const error of result.errors)
          errors.push({ ...error, segments: [...path, ...error.segments] });
        continue;
      }
      const { previous, refinedFrame, pickup, worn, grip, bearing } = result.value;
      const end: number = pickup?.interval.start ?? worn.interval.start;
      custody[custody.indexOf(previous)] = {
        ...previous,
        ...(refinedFrame ? { frame: refinedFrame } : {}),
        interval: { start: previous.interval.start, end },
      };
      const prior = bearings.get(previous);
      if (prior !== undefined) contacts[prior] = { ...contacts[prior]!, end };
      if (pickup) custody.push(pickup);
      if (grip) contacts.push(grip);
      custody.push(worn);
      bearings.set(worn, contacts.length);
      contacts.push(bearing);
      arms.push(...result.value.arms);
      consumed.add(part);
    }
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: { arms, contacts, consumed, custody } };
}

function opposed(frame: Frame) {
  return Q.multiply(frame.rotation, { x: 0, y: 0, z: 1, w: 0 });
}

function selectPinchOffset(
  context: IGoalContext,
  row: Reader.IAction,
  part: Extract<IHumanAction.Part, { type: "handFasten" }>,
  drives: NonNullable<IGoalContext["props"]["drives"]>,
): Frame | undefined {
  const { fastener, side, time, holdEnd } = part.props;
  const { entity, site } = fastener.type === "zip"
    ? fastener.pull[0]
    : fastener.button;
  if (!entity) return undefined;
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const close = times.get(time);
  const open = times.get(holdEnd);
  if (close === undefined || open === undefined) return undefined;
  const rootFrame = context.declarations.get(entity)?.frame;
  const pull0 = drives.at(entity, site, { filmSecond: close }, rootFrame);
  const opposite = drives.opposite?.(entity, site);
  const pull1 = fastener.type === "zip"
    ? drives.at(entity, fastener.pull[1].site, { filmSecond: close }, rootFrame)
    : pull0 && opposite && Rigid.prepareCompose(pull0)(opposite);
  const pull0Mid = drives.at(
    entity,
    site,
    { filmSecond: (close + open) / 2 },
    rootFrame,
  );
  const pull0End = drives.at(
    entity,
    site,
    { filmSecond: open, side: "left" },
    rootFrame,
  );
  const rig = context.rigs.get(row.performer);
  const grip = rig?.sites.get(handSite(side, "grip"));
  const actor = context.base(row.performer, { filmSecond: close });
  const actorEnd = context.base(row.performer, {
    filmSecond: open,
    side: "left",
  });
  const elbowIndex = Index[`${side}LowerArm`];
  const fit = rig?.skeleton && rig.human
    ? prepareLimbFit(rig, `${side}Arm`)
    : null;
  if (!pull0 || !pull1 || !pull0Mid || !pull0End || !rig?.skeleton || !grip ||
      !actor?.bones?.[elbowIndex] || !actorEnd?.bones?.[elbowIndex] || !fit) return undefined;
  const precision = handPrecision(row);
  const thumbSolve = precision.success
    ? prepareDigitContact(rig, side, "thumbPad", precision.value.metres)
    : undefined;
  const indexSolve = precision.success
    ? prepareDigitContact(rig, side, "indexPad", precision.value.metres)
    : undefined;
  const checkDigits = precision.success &&
    thumbSolve?.success &&
    indexSolve?.success;
  const parent = Rigid.prepareParent(grip.frame);
  const basePose = actor.motion?.pose ??
    { skeleton: rig.skeleton.id, root: null, joints: [] };
  const endPose = actorEnd.motion?.pose ??
    { skeleton: rig.skeleton.id, root: null, joints: [] };
  const bendClose = Rigid.preparePoint(actor.root)(
    actor.bones[elbowIndex]!.worldPosition,
  );
  const bendEnd = Rigid.preparePoint(actorEnd.root)(
    actorEnd.bones[elbowIndex]!.worldPosition,
  );
  const handBone = actor.bones[Index[`${side}Hand`]];
  const thumbRest = rigSite(rig, actor.bones, handSite(side, "thumbPad"));
  const indexRest = rigSite(rig, actor.bones, handSite(side, "indexPad"));
  const pinchToGrip = handBone && thumbRest && indexRest ? (() => {
    const handFrame = Rigid.bone(handBone);
    const invHand = Rigid.prepareRelative(handFrame);
    const tPos = invHand(thumbRest).position;
    const iPos = invHand(indexRest).position;
    const mid = V.scale(V.add(tPos, iPos), 0.5);
    return Q.rotateVector(Q.inverse(grip.frame.rotation), V.subtract(grip.frame.position, mid));
  })() : { x: 0, y: 0, z: 0 };
  const midLocal = V.scale(Rigid.prepareRelative(pull0)(pull1).position, 0.5);
  // Closed-form pinch frame: align the hand's pinch normal (+Y/-Y) with the pull
  // normal (+Y of pull0) and point the fingers (+X) along the forearm approach
  // ray projected onto the pull tangent plane.
  const midWorld = Rigid.preparePoint(pull0)(midLocal);
  const rayWorld = V.subtract(midWorld, bendClose);
  const localRay = Q.rotateVector(Q.inverse(pull0.rotation), rayWorld);
  const planarRay = { x: localRay.x, y: 0, z: localRay.z };
  const approachDir = V.length(planarRay) > 1e-6
    ? V.normalize(planarRay)
    : { x: 0, y: 0, z: 1 };
  const spinPullY = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const candidateRots: Frame["rotation"][] = [];
  for (const deg of [0, -45, 45, -90, 90]) {
    const dir = deg === 0
      ? approachDir
      : Q.rotateVector(spinPullY(deg), approachDir);
    candidateRots.push(
      Rotation.aimPlane(
        { x: 0, y: 1, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        dir,
        0,
      ),
      Rotation.aimPlane(
        { x: 0, y: 1, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 0, y: -1, z: 0 },
        dir,
        0,
      ),
      Rotation.aimPlane(
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        { x: 0, y: 1, z: 0 },
        dir,
        0,
      ),
      Rotation.aimPlane(
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        { x: 0, y: -1, z: 0 },
        dir,
        0,
      ),
    );
  }
  const opposed0 = opposed(pull0);
  const opposed1 = opposed(pull1);
  const bodyGeo = rig.geometry ?? rig.segments ?? rig.profile;
  const armBones = new Set<string>([
    `${side}UpperArm`,
    `${side}LowerArm`,
    `${side}Hand`,
    ...Object.values(digitChains(side)).flat(),
  ]);
  const selfPairs = bodyGeo
    ? preparePairs(bodyGeo, null, armBones, true)
    : undefined;
  const slots = bodyGeo
    ? bodyGeo.segments.filter((s) => s.shapes.length).map(({ bone }) => ({
        bone,
        index: Index[bone as Bone],
      }))
    : [];
  const isSelfClear = (bones: IAutoMovieResolvedBones): boolean => {
    if (!selfPairs) return true;
    const map = new Map<string, Frame>();
    for (const { bone, index } of slots) {
      const b = bones[index];
      if (b) map.set(bone, Rigid.bone(b));
    }
    return (selfPairs(map, map)?.depth ??
      0) <=
      Film.FILM_SELF - Film.FILM_REFINEMENT;
  };
  let armOnly: Frame | undefined;
  let digitUnclear: Frame | undefined;
  for (const shift of [pinchToGrip, { x: 0, y: 0, z: 0 }]) {
    for (const rotation of candidateRots) {
      const position = V.add(midLocal, Q.rotateVector(rotation, shift));
      const offset: Frame = { position, rotation };
      const wClose = parent(Rigid.prepareCompose(pull0)(offset));
      const fitClose = fit(
        actor.root,
        basePose,
        actor.bones,
        {
          point: wClose.position,
          rotation: wClose.rotation,
          bend: bendClose,
          reach: "exact",
          contact: grip.frame.position,
        },
        row.action,
      );
      if (!fitClose.success) continue;
      const wMid = parent(Rigid.prepareCompose(pull0Mid)(offset));
      const fitMid = fit(
        actor.root,
        basePose,
        actor.bones,
        {
          point: wMid.position,
          rotation: wMid.rotation,
          bend: bendClose,
          reach: "exact",
          contact: grip.frame.position,
        },
        row.action,
      );
      if (!fitMid.success) continue;
      const wEnd = parent(Rigid.prepareCompose(pull0End)(offset));
      const fitEnd = fit(
        actorEnd.root,
        endPose,
        actorEnd.bones,
        {
          point: wEnd.position,
          rotation: wEnd.rotation,
          bend: bendEnd,
          reach: "exact",
          contact: grip.frame.position,
        },
        row.action,
      );
      if (!fitEnd.success) continue;
      const clear = isSelfClear(fitClose.value.bones) &&
        isSelfClear(fitMid.value.bones) &&
        isSelfClear(fitEnd.value.bones);
      if (!armOnly) armOnly = offset;
      if (!checkDigits) {
        if (clear) return offset;
        digitUnclear ??= offset;
        continue;
      }
      const tFit = thumbSolve!.value!(
        actor.root,
        fitClose.value.pose.joints,
        pull0,
      );
      if (!tFit.success) continue;
      const tRot = Rotation.aimPlane(
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        tFit.value.normal,
        tFit.value.forward,
        0,
      );
      if (!(Q.angle(tRot, opposed0) <= precision.value!.radians)) continue;
      const iFit = indexSolve!.value!(
        actor.root,
        fitClose.value.pose.joints,
        pull1,
      );
      if (!iFit.success) continue;
      const iRot = Rotation.aimPlane(
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        iFit.value.normal,
        iFit.value.forward,
        0,
      );
      if (!(Q.angle(iRot, opposed1) <= precision.value!.radians)) continue;
      if (clear) return offset;
      digitUnclear ??= offset;
    }
  }
  return digitUnclear ?? armOnly;
}
