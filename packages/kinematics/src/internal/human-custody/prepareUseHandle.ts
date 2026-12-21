import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanGraspUse,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import { handleWraps } from "./handleWraps";
import { transverseWrap } from "./transverseWrap";

/** Choose one rigid attachment admissible both at closure and in use. */
export function prepareUseHandle(
  rig: IRig, owner: Reader.ISubject, side: AutoMovieHumanSide, action: string,
  entry: Frame, handle: Frame, grip: Frame, tip: Frame | undefined,
  use: IAutoMovieMotionHumanGraspUse.IUse, symmetry: "round" | "half" | "none" | undefined,
  diameter: number | null | undefined,
  keys?: readonly IFrameKey[],
  context?: ICustodyAction,
  extraFrames?: readonly IFrameKey[],
): IAutoMovieResult<{ handle: Frame; pose: IAutoMoviePose; poses: IAutoMoviePose[] }, IAutoMovieCompilerFinding, null> {
  const { bones, root } = owner;
  const shoulder = bones?.[Index[`${side}UpperArm`]]?.worldPosition;
  const elbow = bones?.[Index[`${side}LowerArm`]]?.worldPosition;
  const hand = bones?.[Index[`${side}Hand`]];
  if (!tip || !(V.distance(tip.position, handle.position) > 0))
    return motionFailure("motion.custody", "affordance", use.tip, "a working point distinct from the handle",
      "The tool has no measured line of use.", ["use", "tip"]);
  if (!symmetry || !diameter || !(diameter > 0 && Number.isFinite(diameter)))
    return motionFailure("motion.custody", "affordance", use.tip, "a handle with symmetry and diameter",
      "The gripping surface cannot be placed.", ["target"]);
  const fit = prepareLimbFit(rig, `${side}Arm`);
  if (!fit || !bones || !rig.skeleton || !shoulder || !elbow || !hand || use.line === "along")
    return motionFailure("motion.custody", "service", use.line, "a measured arm presenting a tool",
      "The requested presentation needs another placement law.", ["use"]);
  const at = typeof use.at === "object" ? use.at.region ?? use.at.type : use.at;
  const place = at && at !== "ahead" ? rigSite(rig, bones, at) : undefined;
  if ((at && at !== "ahead" && !place) || (use.line === "worn" && !place))
    return motionFailure("motion.custody", "reference", at ?? "worn", "a measured use site on the wearer",
      "The presentation site is unavailable.", ["use", "at"]);
  const up = { x: 0, y: 1, z: 0 };
  const ahead = { x: 0, y: 0, z: 1 };
  const level = place ? V.scale(ahead, -1) : ahead;
  const direction = use.line === "forearm" ? level : use.line === "square" ? up :
    use.line === "oblique" ? V.normalize(V.add(level, up)) : { x: side === "right" ? 1 : -1, y: 0, z: 0 };
  const shaft = V.normalize(V.subtract(tip.position, handle.position));
  const pose = owner.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
  const toWorld = Rigid.prepareCompose(root);
  const point = Rigid.preparePoint(root);
  const joint = Rigid.prepareParent(grip);
  const upper = V.distance(elbow, shoulder);
  const lower = V.distance(hand.worldPosition, elbow);
  // A right angle presents the forearm horizontally ahead of the shoulder.
  // Its two offsets are the measured bone lengths of this performer.
  const bend = V.addScaled(shoulder, up, -upper);
  const presented = V.addScaled(bend, ahead, lower);
  const forearm = V.normalize(V.subtract(hand.worldPosition, elbow));
  const neutral = Q.multiply(Rotation.prepareShortestArcFrom(forearm)(ahead), hand.worldRotation);
  const close = Rigid.prepareCompose(entry);
  const axis = Rigid.prepareRelative(close(handle))({ position: point(shoulder), rotation: root.rotation }).position;
  const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const turn = symmetry === "round" ? Math.atan2(axis.z, axis.y) / Q.DEG2RAD : 0;
  // Strictly respect declared handle symmetry: no off-axis roll on symmetry: "none".
  const rotations = symmetry === "none" ? [0]
    : symmetry === "round" ? [turn, turn + 180, turn + 90, turn - 90]
    : [0, 180];
  const approach = Rigid.prepareCompose(handle);
  const pole = point(elbow);
  const usePole = point(bend);
  const shoulderWorld = point(shoulder);
  const entered = V.subtract(pole, shoulderWorld);
  const elbowIndex = Index[`${side}LowerArm`];
  const stageFrames = keys && context
    ? keys.filter(({ time }) => time <= context.row.interval.end).map(({ time, pose: frame }, index) => ({
      place: Rigid.prepareCompose(frame),
      actor: index === 0 ? owner : context.base(owner.id, { filmSecond: time, side: "left" }),
    }))
    : undefined;
  const placeNormal = place && Q.rotateVector(place.rotation, up);
  const opposedPlace = place && { position: place.position, rotation: Q.multiply(place.rotation, { x: 0, y: 0, z: 1, w: 0 }) };
  const acrossProp = use.line === "across" && place && opposedPlace && placeNormal ? (() => {
    const tipNormal = Q.rotateVector(tip.rotation, up);
    if (V.length(V.cross(tipNormal, up)) > 1e-6) {
      const propRot = Rotation.aimPlane(tipNormal, up, V.scale(placeNormal, -1), up, 0);
      return { position: V.subtract(place.position, Q.rotateVector(propRot, tip.position)), rotation: propRot };
    }
    return Rigid.prepareParent(tip)(opposedPlace);
  })() : undefined;
  // The handle runs along local X. A transverse wrap puts that axis
  // across the hand (grip Z). For a round shaft presented in line with
  // the forearm, also try a lengthwise hold (grip X). For a fixed handle
  // (symmetry: "none"), test the 4 cardinal palm-inward wraps plus the
  // closed-form forearm-aligned tangent wraps at closure, use and carry.
  const transverse = [transverseWrap(1), transverseWrap(-1)];
  const axial = [{ x: 1, y: 0, z: 0, w: 0 }, { x: 0, y: 0, z: 1, w: 0 }];
  const wraps = symmetry === "round" && use.line === "forearm"
    ? [...axial, ...transverse]
    : symmetry === "none"
      ? (() => {
        const identityHandle: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
        const baseWraps = handleWraps(side, identityHandle, {
          world: close(handle), elbow: pole,
        }).map(({ rotation }) => rotation);
        if (acrossProp) {
          const useHandleWorld = toWorld(Rigid.prepareCompose(acrossProp)(handle));
          for (const frame of handleWraps(side, identityHandle, { world: useHandleWorld, elbow: usePole }).slice(4))
            baseWraps.push(frame.rotation);
          // Closed-form midpoint between the closure and presentation forearm rays
          // in the handle's tangent plane (strictly 0° normal error, 0 mm offset).
          const rayA = Q.rotateVector(Q.inverse(close(handle).rotation), V.subtract(close(handle).position, pole));
          const rayB = Q.rotateVector(Q.inverse(useHandleWorld.rotation), V.subtract(useHandleWorld.position, usePole));
          const pA = { x: rayA.x, y: 0, z: rayA.z };
          const pB = { x: rayB.x, y: 0, z: rayB.z };
          if (V.length(pA) > 1e-6 && V.length(pB) > 1e-6) {
            const mid = V.add(V.normalize(pA), V.normalize(pB));
            if (V.length(mid) > 1e-6) {
              const handAxis = { x: side === "right" ? 1 : -1, y: 0, z: 0 };
              baseWraps.push(Rotation.aimPlane({ x: 0, y: 1, z: 0 }, handAxis, { x: 0, y: -1, z: 0 }, V.normalize(mid), 0));
            }
          }
        }
        if (stageFrames && stageFrames.length > 1) {
          const last = stageFrames.at(-1)!;
          const lastElbow = last.actor?.bones?.[elbowIndex]
            ? Rigid.preparePoint(last.actor.root)(last.actor.bones[elbowIndex]!.worldPosition)
            : pole;
          for (const frame of handleWraps(side, identityHandle, { world: last.place(handle), elbow: lastElbow }).slice(4))
            baseWraps.push(frame.rotation);
        }
        return baseWraps;
      })()
      : transverse;
  const extras = context && extraFrames?.length
    ? extraFrames.map(({ time, pose: frame }) => ({
      place: Rigid.prepareCompose(frame),
      actor: context.base(owner.id, { filmSecond: time, side: "left" }) ?? context.base(owner.id, { filmSecond: time }),
    })).filter(({ actor }) => !!actor?.bones?.[elbowIndex])
    : [];
  // For a round wearable (explicitly declared via use.round), compute the closed-form
  // seat yaw putting the handle toward the operating shoulder in the seat plane.
  const wornYaws = use.line === "worn" && opposedPlace ? (() => {
    if (!use.round) return [0];
    const handleInTip = Rigid.prepareRelative(tip)(handle).position;
    const shoulderInSeat = Rigid.prepareRelative(opposedPlace)({ position: shoulder, rotation: root.rotation }).position;
    const hRad = Math.hypot(handleInTip.x, handleInTip.z);
    const sRad = Math.hypot(shoulderInSeat.x, shoulderInSeat.z);
    if (hRad > 1e-6 && sRad > 1e-6) {
      const yaw = (Math.atan2(shoulderInSeat.x, shoulderInSeat.z) - Math.atan2(handleInTip.x, handleInTip.z)) / Q.DEG2RAD;
      return [0, yaw, 180];
    }
    return [0, 180];
  })() : undefined;
  let fallback: { handle: Frame; pose: IAutoMoviePose; poses: IAutoMoviePose[] } | undefined;
  for (const angle of rotations) {
    const spin = roll(angle);
    const position = Q.rotateVector(spin, { x: 0, y: diameter / 2, z: 0 });
    for (const wrap of wraps) {
      const rotation = Q.multiply(spin, wrap);
      const attachment = approach({ position, rotation });
      const wrist = joint(close(attachment));
      if (V.distance(shoulderWorld, wrist.position) > upper + lower) continue;
      let reachesUse = false;
      if (use.line === "worn" && place && opposedPlace && placeNormal && wornYaws) {
        for (const yaw of wornYaws) {
          const seat = yaw === 0 ? opposedPlace : {
            position: opposedPlace.position,
            rotation: Q.multiply(Q.prepareAxisAngle(placeNormal)(yaw), opposedPlace.rotation),
          };
          const propAtWear = Rigid.prepareParent(tip)(seat);
          const key = toWorld(joint(Rigid.prepareCompose(propAtWear)(attachment)));
          if (fit(root, pose, bones, { rotation: key.rotation, point: key.position, bend: usePole, reach: "exact" }, action).success) {
            reachesUse = true;
            break;
          }
        }
      } else {
        const relative = Rigid.prepareCompose(grip)(Rigid.inverse(attachment));
        const line = Q.rotateVector(Q.multiply(neutral, relative.rotation), shaft);
        const orientation = Q.multiply(Rotation.prepareShortestArcFrom(line)(direction), neutral);
        const target = place ? V.subtract(place.position,
          Q.rotateVector(orientation, Rigid.preparePoint(relative)(tip.position))) : presented;
        const key = toWorld({ position: target, rotation: orientation });
        reachesUse = fit(root, pose, bones, { rotation: key.rotation, point: key.position, bend: usePole, reach: "exact" }, action).success;
        // When presenting a surface at a named body site across the body (e.g. a camera
        // screen at the nose bridge), admit the upright opposed contact frame so +Y stays up
        // while the working surface strictly opposes the face site normal.
        if (!reachesUse && acrossProp) {
          const faceKey = toWorld(joint(Rigid.prepareCompose(acrossProp)(attachment)));
          reachesUse = fit(root, pose, bones, { rotation: faceKey.rotation, point: faceKey.position, bend: usePole, reach: "exact" }, action).success;
        }
        // When presenting an upright vessel rim square to a face site (e.g. a mug lip
        // at the mouth), test the prop's entered upright orientation first (preserving
        // authored lip-toward-mouth staging) plus the closed-form upright yaw aligning
        // the hand's distal axis with the forearm approaching the mouth.
        if (!reachesUse && use.line === "square" && place) {
          const upYaw = Q.prepareAxisAngle(up);
          const enteredRel = Q.multiply(Q.inverse(root.rotation), entry.rotation);
          const enteredFwd = Q.rotateVector(enteredRel, ahead);
          const enteredYaw = Math.hypot(enteredFwd.x, enteredFwd.z) > 1e-6
            ? Math.atan2(enteredFwd.x, enteredFwd.z) / Q.DEG2RAD : 0;
          const yaws: number[] = [enteredYaw, 0];
          const gripLen = V.length(grip.position);
          if (gripLen > 1e-6) {
            const distalInProp = Q.rotateVector(joint(attachment).rotation, V.scale(grip.position, 1 / gripLen));
            if (Math.hypot(distalInProp.x, distalInProp.z) > 1e-6) {
              const distalAngle = Math.atan2(distalInProp.x, distalInProp.z);
              for (const anchor of [bend, shoulder]) {
                const forearmDir = V.subtract(place.position, anchor);
                if (Math.hypot(forearmDir.x, forearmDir.z) > 1e-6)
                  yaws.push((Math.atan2(forearmDir.x, forearmDir.z) - distalAngle) / Q.DEG2RAD);
              }
            }
          }
          for (const yaw of yaws) {
            const propRot = yaw === 0 ? Q.identity() : upYaw(yaw);
            const propPos = V.subtract(place.position, Q.rotateVector(propRot, tip.position));
            const faceKey = toWorld(joint(Rigid.prepareCompose({ position: propPos, rotation: propRot })(attachment)));
            if (fit(root, pose, bones, { rotation: faceKey.rotation, point: faceKey.position, bend: usePole, reach: "exact" }, action).success) {
              reachesUse = true;
              break;
            }
          }
        }
      }
      if (!reachesUse) continue;
      // At full extension the entered elbow may lie on the goal ray.
      // In that case retain the bend plane of the presentation.
      const ray = V.subtract(wrist.position, shoulderWorld);
      const closurePole = V.length(V.cross(ray, entered)) > 0 ? pole : usePole;
      const closure = fit(root, pose, bones, { point: wrist.position, rotation: wrist.rotation, bend: closurePole,
        reach: "exact", contact: grip.position }, action);
      if (!closure.success) continue;
      if (stageFrames && stageFrames.length > 1) {
        const poses: IAutoMoviePose[] = [closure.value.pose];
        let fitsAll = true;
        for (let i = 1; i < stageFrames.length; ++i) {
          const { place: stagePlace, actor } = stageFrames[i]!;
          const middle = actor?.bones?.[elbowIndex];
          if (!actor?.bones || !middle) { fitsAll = false; break; }
          const stageWrist = joint(stagePlace(attachment));
          const stageResult = fit(actor.root, actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] },
            actor.bones, { point: stageWrist.position, rotation: stageWrist.rotation, reach: "exact",
              bend: Rigid.preparePoint(actor.root)(middle.worldPosition), contact: grip.position }, action);
          if (!stageResult.success) { fitsAll = false; break; }
          poses.push(stageResult.value.pose);
        }
        if (!fitsAll) continue;
        const candidate = { handle: attachment, pose: closure.value.pose, poses };
        if (!fallback) fallback = candidate;
        if (!extras.length) return { success: true, value: candidate };
        let fitsExtra = true;
        for (const { place: extraPlace, actor } of extras) {
          const middle = actor!.bones![elbowIndex]!;
          const extraWrist = joint(extraPlace(attachment));
          if (!fit(actor!.root, actor!.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] },
            actor!.bones!, { point: extraWrist.position, rotation: extraWrist.rotation, reach: "exact",
              bend: Rigid.preparePoint(actor!.root)(middle.worldPosition), contact: grip.position }, action).success) {
            fitsExtra = false;
            break;
          }
        }
        if (fitsExtra) return { success: true, value: candidate };
        continue;
      }
      const candidate = { handle: attachment, pose: closure.value.pose, poses: [closure.value.pose] };
      if (!fallback) fallback = candidate;
      if (!extras.length) return { success: true, value: candidate };
      let fitsExtra = true;
      for (const { place: extraPlace, actor } of extras) {
        const middle = actor!.bones![elbowIndex]!;
        const extraWrist = joint(extraPlace(attachment));
        if (!fit(actor!.root, actor!.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] },
          actor!.bones!, { point: extraWrist.position, rotation: extraWrist.rotation, reach: "exact",
            bend: Rigid.preparePoint(actor!.root)(middle.worldPosition), contact: grip.position }, action).success) {
          fitsExtra = false;
          break;
        }
      }
      if (fitsExtra) return { success: true, value: candidate };
    }
  }
  if (fallback) return { success: true, value: fallback };
  return motionFailure("motion.custody", "reach", use.tip, "one grasp reaching both closure and presentation",
    "The measured arm cannot use this tool from the available grips.", ["use"]);
}
