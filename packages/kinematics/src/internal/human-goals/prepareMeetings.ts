import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
  AutoMovieGeometryViolationCollector,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTargetMeeting as Meeting,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import { goalFrame } from "./goalFrame";
import { placeMeeting } from "./placeMeeting";
import { handSite } from "./handSite";
import type { IGoalContext } from "./IGoalContext";
import type { MeetingFrames } from "./MeetingFrames";

export function prepareMeetings(
  context: IGoalContext,
  actions: readonly IHumanAction[],
): IAutoMovieResult<MeetingFrames, IAutoMovieCompilerFinding, null> {
  const placed = new Map<string, Frame>();
  const pairs = new Map<string, Map<string, Frame>>();
  const frames = new Map<number, Map<Meeting, Frame>>();
  const turns = new Map<string, Frame["rotation"]>();
  for (const { row, parts } of actions) for (const part of parts) {
    if (part.type !== "reachArm") continue;
    for (const [i, stage] of part.props.stages.entries()) {
      if (stage.type !== "goal" || stage.goal.target.type !== "meeting") continue;
      const target = stage.goal.target;
      const { effector, align, offset } = stage.goal;
      const { meeting, role } = target;
      // An unaccepted offer has only the first palm. There is no opposed
      // contact and the responder has no arm goal to pair with it.
      const offer = meeting.kind === "handshake" && !stage.touch && role === meeting.roles[0]?.name;
      const rim = meeting.kind === "toast" && effector.type === "held" && effector.site !== undefined;
      const fist = (meeting.kind === "fistBump" || (meeting.kind === "toast" && effector.type === "hand")) &&
        effector.type === "hand" && effector.surface === "fist";
      const autoPlaced = meeting.kind === "lowFive" || meeting.kind === "highFive" ||
        meeting.kind === "handshake" || meeting.kind === "fistBump" || (meeting.kind === "toast" && fist);
      if ((!rim && !fist && meeting.kind !== "handshake" && meeting.kind !== "highFive" && meeting.kind !== "lowFive") || target.contact === "elbow" || meeting.prop !== undefined ||
          (!meeting.at && !autoPlaced) || (stage.goal.track === "live" && meeting.at?.type !== "world"))
        return motionFailure("motion.meeting", "service", meeting.kind, "a placed high five, low five, handshake, fist bump or pair of rims",
          "The meeting has no supported placement law or measured height bands.", [row.action, role]);
      const [first, second] = meeting.roles;
      if (!first || !second || meeting.roles.length !== 2 || first.subject === second.subject ||
          first.name === second.name || (role !== first.name && role !== second.name))
        return motionFailure("motion.meeting", "reference", role, "two distinct meeting roles",
          "The meeting does not identify two participants.", [row.action, role]);
      const actor = first.name === role ? first : second;
      // A group toast has an outer role for each guest and two local
      // roles per pair. The named performer still owns exactly one rim or fist.
      const local = row.role === null || row.role === role ||
        (meeting.kind === "toast" && !meeting.roles.some((item) => item.name === row.role));
      if (actor.subject !== row.performer || !local ||
          actor.side !== part.props.side || (fist && effector.side !== actor.side) ||
          (!rim && !fist && (effector.type !== "hand" || effector.side !== actor.side ||
          (effector.surface ?? "palm") !== "palm")) || align === "contact" || offset || (!offer && !stage.touch))
        return motionFailure("motion.meeting", "conflict", role, "the named palm on its own role frame",
          "The role, performer, hand or contact alignment differs.", [row.action, role]);
      const start = row.instants.find((item) => item.name === stage.start)?.filmSecond;
      const leave = stage.end ?? part.props.stages[i + 1]?.start ?? part.props.back;
      const end = leave === undefined ? row.interval.end :
        row.instants.find((item) => item.name === leave)?.filmSecond;
      if (start === undefined || end === undefined || start > end || end > row.interval.end)
        return motionFailure("motion.meeting", "timing", role, "a complete contact window",
          "The meeting requires both arrival and separation.", [row.action, role]);
      let frame: Frame;
      if (!meeting.at) {
        const autoKind = meeting.kind === "lowFive" || meeting.kind === "highFive" ||
          meeting.kind === "handshake" || meeting.kind === "fistBump" || meeting.kind === "toast"
          ? meeting.kind : undefined;
        const key = JSON.stringify([meeting.kind, start, first.subject, first.side, second.subject, second.side]);
        const resolved = placed.get(key) ?? (autoKind ? placeMeeting(context, start, autoKind, first, second) : undefined);
        if (!resolved) return motionFailure("motion.meeting", "reach", role, "two reachable hands on the meeting band",
          "The meeting needs two measured arms and a shared reachable height band.", [row.action, role]);
        placed.set(key, resolved);
        frame = resolved;
      } else if (meeting.at.type === "world") frame = meeting.at.transform;
      else {
        // Both roles read the first listed performer's measures and pose at arrival.
        const instant = { filmSecond: start };
        const owner = context.base(first.subject, instant);
        if (!owner) return motionFailure("motion.meeting", "reference", first.subject,
          "the first role at contact", "The meeting has no reference pose.", [row.action, role]);
        const placed = goalFrame(context, meeting.at, instant, owner);
        if (!placed.success) return placed;
        frame = placed.value;
      }
      const rotation = frame.rotation;
      const collector = new AutoMovieGeometryViolationCollector();
      collector.unitQuaternion("rotation", rotation, "meeting frame");
      if (collector.items.length || ![...Object.values(frame.position), ...Object.values(rotation)].every(Number.isFinite))
        return motionFailure("motion.meeting", "range", role, "a rigid meeting frame",
          "The meeting must have a finite position and unit rotation.", [row.action, role]);
      const at = frames.get(start) ?? new Map<Meeting, Frame>();
      frames.set(start, at);
      if (offer) {
        at.set(target, frame);
        continue;
      }
      const stroke = parts.find((p) => p.type === "of" && p.props.effector?.type === "hand" &&
        p.props.effector.side === actor.side && p.props.start === stage.start);
      const pump = stroke?.type === "of" ? stroke.props : undefined;
      const stop = pump && row.instants.find((item) => item.name === pump.end)?.filmSecond;
      if (meeting.kind === "handshake" && first.side !== second.side)
        return motionFailure("motion.meeting", "conflict", role, "a same-side clasp",
          "The handshake roles have different hands.", [row.action, role]);
      if (pump && (meeting.kind !== "handshake" || pump.stroke.type !== "meeting" ||
          pump.effector?.type !== "hand" || (pump.effector.surface ?? "palm") !== "palm" ||
          pump.events !== undefined || pump.envelope === "sine2" ||
          JSON.stringify(pump.stroke.meeting.frames[role]) !== JSON.stringify(target) ||
          !Number.isFinite(pump.stroke.amplitude) || !Number.isSafeInteger(pump.count) || pump.count <= 0 ||
          stop === undefined || stop <= start || stop > end))
        return motionFailure("motion.meeting", "conflict", role, "a palm pump within the clasp",
          "The stroke must follow the meeting on its contact window.", [row.action, role]);
      const key = JSON.stringify([meeting.kind, meeting.roles.map(({ name, subject, side }) =>
        [name, subject, side]), start, end, stop, pump?.count,
        pump?.stroke.type === "meeting" ? pump.stroke.amplitude : undefined]);
      const pair = pairs.get(key) ?? new Map<string, Frame>();
      const reference = pair.values().next().value;
      const sign = reference && Q.dot(reference.rotation, rotation) < 0 ? -1 : 1;
      if (pair.has(role) || (reference && (!V.equals(reference.position, frame.position) ||
          reference.rotation.x !== sign * rotation.x || reference.rotation.y !== sign * rotation.y ||
          reference.rotation.z !== sign * rotation.z || reference.rotation.w !== sign * rotation.w)))
        return motionFailure("motion.meeting", "conflict", role, "one shared palm placement",
          "A role is repeated or the two placements disagree.", [row.action, role]);
      pair.set(role, frame);
      pairs.set(key, pair);
      if (rim || fist) {
        // Keep both glasses or fists upright about the placed up axis and
        // oppose them along the horizontal line between the two holders.
        const up = { x: 0, y: 1, z: 0 };
        const vertical = Q.rotateVector(rotation, up);
        let facing = turns.get(key);
        const from = context.base(first.subject, { filmSecond: start })?.root;
        const to = context.base(second.subject, { filmSecond: start })?.root;
        const line = from && to && V.subtract(to.position, from.position);
        if (!line || !(V.length(V.cross(vertical, line)) > 0))
          return motionFailure("motion.meeting", "reference", role, "two separated participants",
            "The pair has no horizontal line of approach.", [row.action, role]);
        if (fist) {
          const subject = context.base(actor.subject, { filmSecond: start });
          const side = part.props.side;
          const shoulder = subject?.bones?.[Index[`${side}UpperArm`]];
          const reach = subject && shoulder
            ? V.subtract(frame.position, Rigid.preparePoint(subject.root)(shoulder.worldPosition))
            : undefined;
          const dir = reach && V.length(V.cross(vertical, reach)) > 1e-4
            ? reach : actor === first ? line : V.scale(line, -1);
          const dirUnit = V.normalize(V.addScaled(dir, vertical, -V.dot(dir, vertical)));
          // fist sockets register +Y on the knuckles and +Z on the palm side.
          // Mimed toasts keep the palm inward (thumb up); fist bumps prefer
          // the palm down and roll about the knuckle normal only if needed for ROM.
          const palmAxis = meeting.kind === "toast"
            ? V.scale(V.cross(vertical, dirUnit), side === "right" ? 1 : -1)
            : V.scale(vertical, -1);
          let fistRot = Rotation.aimPlane(up, { x: 0, y: 0, z: 1 }, dirUnit, palmAxis, 0);
          const rig = context.rigs.get(actor.subject);
          const fistSite = rig?.sites.get(handSite(side, "fist"));
          const elbow = subject?.bones?.[Index[`${side}LowerArm`]];
          const fit = rig?.skeleton && rig.human ? prepareLimbFit(rig, `${side}Arm`) : null;
          if (subject && subject.bones && elbow && fistSite && rig?.skeleton && fit) {
            const parent = Rigid.prepareParent(fistSite.frame);
            const pose = subject.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
            const bend = Rigid.preparePoint(subject.root)(elbow.worldPosition);
            const fits = (rot: Frame["rotation"]): boolean => {
              const w = parent({ position: frame.position, rotation: rot });
              return fit(subject.root, pose, subject.bones!, {
                point: w.position, rotation: w.rotation, bend, reach: "exact", contact: fistSite.frame.position,
              }, row.action).success;
            };
            if (!fits(fistRot)) {
              const spin = Q.prepareAxisAngle(up);
              for (const deg of [15, -15, 30, -30, 45, -45, 60, -60, 75, -75, 90, -90]) {
                const candidate = Q.multiply(fistRot, spin(deg));
                if (fits(candidate)) { fistRot = candidate; break; }
              }
            }
          }
          at.set(target, { position: frame.position, rotation: fistRot });
          continue;
        }
        if (!facing) {
          facing = Rotation.aimPlane(up, { x: 0, y: 0, z: 1 }, vertical, line, 0);
          turns.set(key, facing);
        }
        if (effector.type === "held" && effector.site !== undefined) {
          const socket = actor.side === "left" ? "gripLeft" : "gripRight";
          const hold = (context.custody ?? []).find((c) => c.prop === effector.prop &&
            c.carrier === actor.subject && c.site === socket && !c.moving &&
            c.interval.start <= start && c.interval.end >= end);
          const grip = hold && context.rigs.get(actor.subject)?.sites.get(socket);
          const lipLocal = context.props.sites.get(effector.prop)?.get(effector.site);
          if (hold && grip && lipLocal) {
            const wristToProp = Rigid.prepareCompose(grip.frame)(hold.frame);
            const wristInProp = Rigid.prepareLocalPoint(wristToProp)({ x: 0, y: 0, z: 0 });
            const lipRadius = Math.hypot(lipLocal.position.x, lipLocal.position.z);
            const wristRadius = Math.hypot(wristInProp.x, wristInProp.z);
            const roundHandle = context.props.participants?.get(effector.prop)?.affordances
              ?.some((a) => a.kind === "handle" && a.symmetry === "round");
            if (lipRadius > 0 && wristRadius > 0 &&
                (roundHandle || wristInProp.x * lipLocal.position.x + wristInProp.z * lipLocal.position.z > 0)) {
              // Keep the gripping hand directly on the holder's own side across any
              // round carry yaw, and touch the circular rim at frame.position.
              const dir = V.normalize(V.addScaled(line, vertical, -V.dot(line, vertical)));
              const toward = actor === first ? dir : V.scale(dir, -1);
              const wYaw = Math.atan2(wristInProp.x, wristInProp.z) / Q.DEG2RAD;
              const propRotation = Q.multiply(facing, Q.prepareAxisAngle(up)(actor === first ? 180 - wYaw : -wYaw));
              const propCenter = V.addScaled(
                V.addScaled(frame.position, vertical, -lipLocal.position.y),
                toward,
                -lipRadius,
              );
              at.set(target, Rigid.prepareCompose({ position: propCenter, rotation: propRotation })(lipLocal));
              continue;
            }
          }
        }
        at.set(target, { position: frame.position, rotation: actor === first ? facing :
          Q.multiply(facing, { x: 0, y: 1, z: 0, w: 0 }) });
        continue;
      }
      // A repeated declaration may reach a different place on each occurrence.
      const aligned = role === first.name ? frame.rotation : Q.multiply(frame.rotation,
        meeting.kind !== "highFive" ? { x: 1, y: 0, z: 0, w: 0 } : { x: 0, y: 0, z: 1, w: 0 });
      // Split the thumb root's angle to the palm transverse axis between
      // the two hands. Their centres and opposed surface normals stay fixed.
      let turn: Frame["rotation"] | undefined;
      if (meeting.kind === "handshake" && parts.some((p) => p.type === "handClose" &&
          p.props.side === actor.side && p.props.start === stage.start &&
          p.props.target.entity === (actor === first ? second : first).subject &&
          p.props.target.site === handSite(p.props.side))) {
        const id = actor.side + actor.subject;
        turn = turns.get(id);
        if (!turn) {
          const rig = context.rigs.get(actor.subject);
          const palm = rig?.sites.get(handSite(actor.side));
          const base = rig?.skeleton?.bones.find((bone) => bone.bone === `${actor.side}ThumbMetacarpal`);
          turn = Q.identity();
          if (palm && base && base.parent === palm.bone) {
            const { x, z } = Rigid.prepareRelative(palm.frame)({
              position: base.rest.translation, rotation: palm.frame.rotation,
            }).position;
            if (x !== 0) turn = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(Math.atan(z / x) * 0.5 / Q.DEG2RAD);
          }
          turns.set(id, turn);
        }
      }
      at.set(target, { position: frame.position, rotation: turn ? Q.multiply(aligned, turn) : aligned });
    }
  }
  for (const [key, pair] of pairs)
    if (pair.size !== 2) return motionFailure("motion.meeting", "timing", key,
      "two roles with identical contact times", "The other palm has no matching contact window.");
  return { success: true, value: frames };
}
