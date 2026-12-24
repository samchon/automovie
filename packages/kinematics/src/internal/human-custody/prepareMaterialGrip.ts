import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import { gripFrame } from "./gripFrame";
import { prepareApproach } from "./prepareApproach";
import { prepareCarrySocket } from "./prepareCarrySocket";
import { prepareRigidPath } from "./prepareRigidPath";

export function prepareMaterialGrip(
  context: ICustodyAction,
  request: Extract<IHumanAction.Part, { type: "gripOn" }>["props"],
  item: IRetainedProps["declarations"][number],
  contacts: Reader.IContact[],
  terminal: number,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { row, times, rigs, arms, base } = context;
  const { target, side, stages, release, back } = request;
  const { performer, action } = row;
  if (target.type !== "material" || target.entity === undefined) {
    return motionFailure(
      "motion.custody",
      "service",
      target.type,
      "a soft material particle target",
      "The grip does not target a soft material particle.",
    );
  }
  const prop: string = target.entity;
  const soft = item.soft;
  if (!soft || soft.type !== "textile") {
    return motionFailure(
      "motion.custody",
      "service",
      prop,
      "a deformable textile or cord prop",
      "Material particle grips require a soft textile or cord.",
    );
  }
  const particleCount = soft.columns * soft.rows;
  const { particle, anchored } = target;
  if (
    particle === undefined ||
    !Number.isSafeInteger(particle) ||
    particle < 0 ||
    particle >= particleCount
  ) {
    return motionFailure(
      "motion.custody",
      "range",
      particle ?? null,
      `a particle index in [0, ${particleCount - 1}]`,
      "The requested material particle lies outside the textile grid.",
      ["target", "particle"],
    );
  }
  if (anchored && !soft.anchors?.length) {
    return motionFailure(
      "motion.custody",
      "reference",
      prop,
      "an anchored textile or cord",
      "This material grip requires at least one declared anchor.",
      ["target", "anchored"],
    );
  }
  if (request.take) {
    return motionFailure(
      "motion.custody",
      "parameter",
      prop,
      "a non-custodial material particle grip",
      "A soft particle grip cannot transfer rigid root custody.",
      ["take"],
    );
  }
  const start = request.start === undefined
    ? row.entry
    : times.get(request.start);
  const time = times.get(request.time);
  const end = release === undefined ? terminal : times.get(release);
  const returned = back === undefined ? end : times.get(back);
  if (start === undefined || time === undefined || end === undefined || returned === undefined ||
      start < row.interval.start || start >= time || time > row.interval.end || time > end ||
      end > returned || (back !== undefined &&
        (release === undefined ||
        returned <= end)) ||
      (release !== undefined && returned > row.interval.end)) {
    return motionFailure(
      "motion.custody",
      "timing",
      request.time,
      "an ordered material approach, grasp and release",
      "The material grip window cannot be bound.",
    );
  }
  if (contacts.some((c) => c.kind === "grip" && c.support.kind === "prop" &&
      c.support.subject === prop && c.support.materialParticle === particle &&
      c.start < end && time < c.end)) {
    return motionFailure(
      "motion.custody",
      "conflict",
      particle,
      "distinct material particles for concurrent grips",
      "Another hand already grips this material particle.",
      ["target", "particle"],
    );
  }
  const socket = side === "left" ? "gripLeft" : "gripRight";
  const rig = rigs.get(performer);
  const grip = rig?.sites.get(socket);
  if (!rig || !grip || grip.bone !== `${side}Hand`) {
    return motionFailure(
      "motion.custody",
      "reference",
      socket,
      "a measured socket on the named hand",
      "The hand has no registered grip frame.",
      ["side"],
    );
  }
  if (!stages?.length) {
    return motionFailure(
      "motion.custody",
      "parameter",
      prop,
      "at least one material grip stage",
      "A material grip needs a spatial arrival target.",
      ["stages"],
    );
  }
  const ownerAtTime = base(performer, { filmSecond: time });
  if (!ownerAtTime) {
    return motionFailure(
      "motion.custody",
      "reference",
      performer,
      "a posed performer at closure",
      "The approach has no measured end posture.",
    );
  }
  // A deformable particle constrains only a 3D point; align the pinching hand
  // with an in-ROM forward carry orientation at each stage when no rigid site exists.
  const fit = rig.human && rig.skeleton
    ? prepareLimbFit(rig, `${side}Arm`)
    : null;
  const carryRotations: Frame["rotation"][] = [];
  if (rig.human && rig.skeleton) {
    for (const elbowDeg of [90, 60, 30, 12]) {
      const carry = prepareCarrySocket(
        rig,
        ownerAtTime,
        side,
        grip.frame,
        elbowDeg,
      );
      if (carry.success) carryRotations.push(carry.value.rotation);
    }
  }
  const gripParent = Rigid.prepareParent(grip.frame);
  const elbowIdx = Index[`${side}LowerArm`];
  const pickPinchRotation = (
    actor: Reader.ISubject,
    position: Frame["position"],
    fallback: Frame["rotation"],
  ): Frame["rotation"] => {
    if (!carryRotations.length) return fallback;
    if (!fit || !rig.skeleton || !actor.bones) return carryRotations[0]!;
    const elbow = actor.bones[elbowIdx];
    if (!elbow) return carryRotations[0]!;
    const basePose = actor.motion?.pose ??
      { skeleton: rig.skeleton.id, root: null, joints: [] };
    const bend = Rigid.preparePoint(actor.root)(elbow.worldPosition);
    const tryRot = (rotation: Frame["rotation"]): boolean => {
      const wrist = gripParent({ position, rotation });
      return fit(
        actor.root,
        basePose,
        actor.bones!,
        {
          point: wrist.position,
          rotation: wrist.rotation,
          bend,
          reach: "exact",
          contact: grip.frame.position,
        },
        action,
      ).success;
    };
    for (const rot of carryRotations) {
      if (tryRot(rot)) return rot;
    }
    const shoulder = actor.bones[Index[`${side}UpperArm`]];
    const gripDirLen = V.length(grip.frame.position);
    if (shoulder && gripDirLen > 1e-6) {
      const shWorld = Rigid.preparePoint(actor.root)(shoulder.worldPosition);
      const aim = V.subtract(position, shWorld);
      const aimLen = V.length(aim);
      if (aimLen > 1e-6) {
        const aimDir = V.scale(aim, 1 / aimLen);
        const baseRot = carryRotations[0]!;
        const baseWristRot = Q.multiply(
          baseRot,
          Q.inverse(grip.frame.rotation),
        );
        const localFinger = V.scale(grip.frame.position, 1 / gripDirLen);
        const axes = [{ x: 0, y: 0, z: 1 }, localFinger];
        for (const axisLocal of axes) {
          const curAxis = Q.rotateVector(baseWristRot, axisLocal);
          const cross = V.cross(curAxis, aimDir);
          const crossLen = V.length(cross);
          const dot = Math.max(-1, Math.min(1, V.dot(curAxis, aimDir)));
          const delta = crossLen > 1e-6
            ? Q.prepareAxisAngle(V.scale(cross, 1 / crossLen))(
                Math.atan2(crossLen, dot) / Q.DEG2RAD,
              )
            : Q.identity();
          const aligned = Q.multiply(delta, baseRot);
          for (
            const roll of
            [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180]
          ) {
            const candidate = roll === 0
              ? aligned
              : Q.multiply(Q.prepareAxisAngle(aimDir)(roll), aligned);
            if (tryRot(candidate)) return candidate;
          }
        }
      }
    }
    return carryRotations[0]!;
  };
  const keys: IFrameKey[] = [];
  for (const [index, stage] of stages.entries()) {
    if (stage.type !== "goal") {
      return motionFailure(
        "motion.custody",
        "service",
        stage.type,
        "a hand goal stage",
        "Material grips support hand goal stages.",
        ["stages", index],
      );
    }
    const { effector, target: goalTarget } = stage.goal;
    if (
      effector.type !== "hand" ||
      effector.side !== side ||
      (effector.surface ??
      "grip") !== "grip"
    ) {
      return motionFailure(
        "motion.custody",
        "conflict",
        side,
        "a grip effector on the same hand",
        "The stage effector does not match the gripping hand.",
        ["stages", index],
      );
    }
    const stageTime = times.get(stage.start);
    const stageEnd = stage.end === undefined ? stageTime : times.get(stage.end);
    if (stageTime === undefined || stageEnd === undefined || stageTime > stageEnd ||
        stageTime < time || stageEnd > end || (keys.length > 0 &&
          stageTime <= keys.at(-1)!.time)) {
      return motionFailure(
        "motion.custody",
        "timing",
        stage.start,
        "ordered stage instants inside the grip window",
        "The material stage lies outside the grip window or out of order.",
        ["stages", index],
      );
    }
    const actor = base(performer, { filmSecond: stageTime });
    if (!actor) {
      return motionFailure(
        "motion.custody",
        "reference",
        performer,
        "a posed performer at the material stage",
        "The performer has no base pose at this instant.",
        ["stages", index],
      );
    }
    const resolved = context.resolve(
      goalTarget,
      item.frame,
      prop,
      actor,
      stageTime,
    );
    if (!resolved.success) return resolved;
    const position = stage.goal.offset
      ? {
          x: resolved.value.position.x + stage.goal.offset.position.x,
          y: resolved.value.position.y + stage.goal.offset.position.y,
          z: resolved.value.position.z + stage.goal.offset.position.z,
        }
      : resolved.value.position;
    const pose: Frame = {
      position,
      rotation: pickPinchRotation(actor, position, resolved.value.rotation),
    };
    keys.push({ time: stageTime, pose });
    if (stageEnd > stageTime) keys.push({ time: stageEnd, pose });
  }
  if (keys[0]!.time !== time) {
    return motionFailure(
      "motion.custody",
      "timing",
      request.time,
      "an arrival stage at the grasp instant",
      "The first material stage must start at the grasp instant.",
    );
  }
  if (keys.at(-1)!.time < end) {
    keys.push({ time: end, pose: keys.at(-1)!.pose });
  }
  const approached = prepareApproach(
    context,
    side,
    start,
    time,
    keys[0]!.pose,
    ownerAtTime,
  );
  if (!approached.success) return approached;
  if (time < end) {
    const read = prepareRigidPath(keys);
    if (!read) {
      return motionFailure(
        "motion.custody",
        "timing",
        prop,
        "a valid material stroke path",
        "The material stages have no valid time span.",
      );
    }
    arms.push({
      performer,
      side,
      action,
      start: time,
      end,
      at: (instant) => read(instant.filmSecond),
    });
    contacts.push({
      performer,
      action,
      part: side === "left" ? "leftHand" : "rightHand",
      kind: "grip",
      counterpart: prop,
      start: time,
      end,
      support: {
        kind: "prop",
        subject: prop,
        materialParticle: particle,
        carries: false,
      },
    });
  }
  if (back !== undefined && returned > end) {
    const exitOwner = base(performer, { filmSecond: returned, side: "left" });
    const exitGrip = exitOwner && gripFrame(rigs, exitOwner, side);
    if (!exitOwner || !exitGrip) {
      return motionFailure(
        "motion.custody",
        "reference",
        back,
        "a return posture after material release",
        "The return frame is missing.",
      );
    }
    const withdraw = prepareRigidPath([
      { time: end, pose: keys.at(-1)!.pose },
      { time: returned, pose: exitGrip },
    ])!;
    arms.push({
      performer,
      side,
      action,
      start: end,
      end: returned,
      at: (instant) => withdraw(instant.filmSecond),
    });
  }
  return { success: true, value: null };
}
