import {
  AutoMovieGeometryViolationCollector,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieMotionFrameTargetMeeting as Meeting,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { MeetingFrames } from "./MeetingFrames";
import { goalFrame } from "./goalFrame";
import { handSite } from "./handSite";
import { meetingPalm } from "./meetingPalm";
import { placeMeeting } from "./placeMeeting";
import { sameStructure } from "./sameStructure";

export function prepareMeetings(
  context: IGoalContext,
  actions: readonly IHumanAction[],
): IAutoMovieResult<MeetingFrames, IAutoMovieCompilerFinding, null> {
  const placed = new Map<string, NonNullable<ReturnType<typeof placeMeeting>>>();
  const pairs = new Map<string, Map<string, Frame>>();
  const frames = new Map<number, Map<Meeting, Frame>>();
  const turns = new Map<string, Frame["rotation"]>();
  for (const { row, parts } of actions) for (const part of parts) {
    if (part.type !== "reachArm") continue;
    context.visit?.(row);
    for (const [i, stage] of part.props.stages.entries()) {
      if (stage.type !== "goal" || stage.goal.target.type !== "meeting")
        continue;
      const target = stage.goal.target;
      const { effector, align, offset } = stage.goal;
      const { meeting, role } = target;
      const [first, second] = meeting.roles;
      // A braced pair shares an elbow axis throughout the entire reach.
      // Its contact and turn stages are prepared together by prepareBracedMeeting.
      if ("elbows" in meeting && part.props.brace) continue;
      // An unaccepted offer has only the first role's hand, without opposed touch.
      const offer = !stage.touch && role === first?.name;
      const rim = effector.type === "held" && effector.site !== undefined;
      const fist = effector.type === "hand" && effector.surface === "fist";
      const ordinary = "elbows" in meeting ? undefined : meeting;
      const autoPlace = ordinary?.placement?.height && ordinary.placement.facing
        ? {
            height: ordinary.placement.height,
            facing: ordinary.placement.facing,
            roll: ordinary.placement.roll,
          }
        : undefined;
      if (!ordinary || target.contact === "elbow" || ordinary.prop !== undefined ||
          (!ordinary.at &&
            !autoPlace) || (stage.goal.track === "live" &&
            ordinary.at?.type !== "world"))
        return motionFailure("motion.meeting", "service", meeting.kind, "a placed hand or held-surface meeting",
          "The meeting has no supported placement law or measured height bands.", [row.action, role]);
      if (!first || !second || meeting.roles.length !== 2 || first.subject === second.subject ||
          first.name === second.name || (role !== first.name &&
            role !== second.name))
        return motionFailure("motion.meeting", "reference", role, "two distinct meeting roles",
          "The meeting does not identify two participants.", [row.action, role]);
      const actor = first.name === role ? first : second;
      // A multi-pair group meeting gives each guest an outer role and two local
      // roles per pair. The named performer still owns exactly one effector.
      const local = row.role === null || row.role === role ||
        !meeting.roles.some((item) => item.name === row.role);
      if (actor.subject !== row.performer || !local ||
          actor.side !== part.props.side || (fist &&
            effector.side !== actor.side) ||
          (!rim && !fist && (effector.type !== "hand" || effector.side !== actor.side ||
          (effector.surface ??
            "palm") !== "palm")) || align === "contact" || offset || (!offer &&
            !stage.touch))
        return motionFailure("motion.meeting", "conflict", role, "the named surface on its own role frame",
          "The role, performer, hand or contact alignment differs.", [row.action, role]);
      const start = row.instants.find(
        (item) => item.name === stage.start,
      )?.filmSecond;
      const leave = stage.end ??
        part.props.stages[i +
        1]?.start ??
        part.props.back;
      const end = leave === undefined
        ? row.interval.end
        : row.instants.find((item) => item.name === leave)?.filmSecond;
      if (
        start === undefined ||
        end === undefined ||
        start > end ||
        end > row.interval.end
      )
        return motionFailure("motion.meeting", "timing", role, "a complete contact window",
          "The meeting requires both arrival and separation.", [row.action, role]);
      const clasps = parts.some((p) => p.type === "handClose" &&
        p.props.side === actor.side && p.props.start === stage.start &&
        p.props.target.entity === (actor === first ? second : first).subject &&
        p.props.target.site === handSite(p.props.side));
      let frame: Frame;
      let measured: Frame["rotation"] | undefined;
      if (!ordinary.at) {
        const surface = effector.type === "hand"
          ? (effector.surface ?? "palm")
          : "palm";
        const key = [
          autoPlace ? `${autoPlace.height}|${autoPlace.facing}|${autoPlace.roll ?? ""}` : "u",
          tagOptionalNumber(start),
          tagString(first.subject),
          tagValue(first.side),
          tagString(second.subject),
          tagValue(second.side),
          tagString(surface),
          clasps ? "1" : "0",
        ].join("|");
        const resolved = placed.get(key) ??
          (autoPlace ? placeMeeting(context, start, autoPlace, first, second, surface, clasps) : undefined);
        if (!resolved) return motionFailure("motion.meeting", "reach", role, "two reachable hands on the meeting band",
          "The meeting needs two measured arms and a shared reachable height band.", [row.action, role]);
        placed.set(key, resolved);
        frame = resolved[0];
        measured = resolved[actor === first ? 1 : 2];
      } else if (ordinary.at.type === "world") frame = ordinary.at.transform;
      else {
        // Both roles read the first listed performer's measures and pose at arrival.
        const instant = { filmSecond: start };
        const owner = context.base(first.subject, instant);
        if (!owner) return motionFailure("motion.meeting", "reference", first.subject,
          "the first role at contact", "The meeting has no reference pose.", [row.action, role]);
        const placed = goalFrame(context, ordinary.at, instant, owner);
        if (!placed.success) return placed;
        frame = placed.value;
      }
      const rotation = frame.rotation;
      const collector = new AutoMovieGeometryViolationCollector();
      collector.unitQuaternion("rotation", rotation, "meeting frame");
      if (collector.items.length ||
          Math3.overflowsBinary64(frame.position.x) ||
          Math3.overflowsBinary64(frame.position.y) ||
          Math3.overflowsBinary64(frame.position.z))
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
      const stop = pump &&
        row.instants.find((item) => item.name === pump.end)?.filmSecond;

      if (clasps && first.side !== second.side)
        return motionFailure("motion.meeting", "conflict", role, "a same-side clasp",
          "The clasped roles have different hands.", [row.action, role]);
      if (pump && (pump.stroke.type !== "meeting" ||
          pump.effector?.type !== "hand" || (pump.effector.surface ??
            "palm") !== "palm" ||
          pump.events !== undefined || pump.envelope === "sine2" ||
          !sameStructure(pump.stroke.meeting.frames[role], target) ||
          !Number.isSafeInteger(pump.count) || pump.count <= 0 ||
          stop === undefined || stop <= start || stop > end))
        return motionFailure("motion.meeting", "conflict", role, "a palm pump within the clasp",
          "The stroke must follow the meeting on its contact window.", [row.action, role]);
      const roleKey = meeting.roles
        .map(({ name, subject, side }) => `${tagString(name)}:${tagString(subject)}:${tagValue(side)}`)
        .join(",");
      const key = [
        tagString(meeting.kind),
        roleKey,
        tagOptionalNumber(start),
        tagOptionalNumber(end),
        tagOptionalNumber(stop),
        tagOptionalNumber(pump?.count),
        tagOptionalNumber(pump?.stroke.type === "meeting" ? pump.stroke.amplitude : undefined),
      ].join("|");
      const pair = pairs.get(key) ?? new Map<string, Frame>();
      const reference = pair.values().next().value;
      const sign = reference && Q.dot(reference.rotation, rotation) < 0
        ? -1
        : 1;
      if (pair.has(role) || (reference && (!V.equals(reference.position, frame.position) ||
          reference.rotation.x !== sign * rotation.x || reference.rotation.y !== sign * rotation.y ||
          reference.rotation.z !== sign * rotation.z || reference.rotation.w !== sign * rotation.w)))
        return motionFailure("motion.meeting", "conflict", role, "one shared palm placement",
          "A role is repeated or the two placements disagree.", [row.action, role]);
      pair.set(role, frame);
      pairs.set(key, pair);
      if (measured && !rim) {
        at.set(target, { position: frame.position, rotation: measured });
        continue;
      }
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
            ? V.subtract(
                frame.position,
                Rigid.preparePoint(subject.root)(shoulder.worldPosition),
              )
            : undefined;
          const dir = reach && V.length(V.cross(vertical, reach)) > 0
            ? reach
            : actor === first
              ? line
              : V.scale(line, -1);
          const dirUnit = V.normalize(
            V.addScaled(dir, vertical, -V.dot(dir, vertical)),
          );
          // fist sockets register +Y on the knuckles and +Z on the palm side.
          // Honor the declared tangent roll preference, then fall back within arm ROM.
          const downAxis = V.scale(vertical, -1);
          const inwardAxis = V.scale(
            V.cross(vertical, dirUnit),
            side === "right" ? 1 : -1,
          );
          const preferMedial = ordinary.placement?.roll === "medial";
          let fistRot = Rotation.aimPlane(
            up,
            { x: 0, y: 0, z: 1 },
            dirUnit,
            preferMedial ? inwardAxis : downAxis,
            0,
          );
          const rig = context.rigs.get(actor.subject);
          const fistSite = rig?.sites.get(handSite(side, "fist"));
          const elbow = subject?.bones?.[Index[`${side}LowerArm`]];
          const fit = rig?.skeleton && rig.human
            ? prepareLimbFit(rig, `${side}Arm`)
            : null;
          if (
            subject &&
            subject.bones &&
            elbow &&
            fistSite &&
            rig?.skeleton &&
            fit
          ) {
            const parent = Rigid.prepareParent(fistSite.frame);
            const pose = subject.motion?.pose ??
              { skeleton: rig.skeleton.id, root: null, joints: [] };
            const bend = Rigid.preparePoint(subject.root)(elbow.worldPosition);
            const fits = (rot: Frame["rotation"]): boolean => {
              const w = parent({ position: frame.position, rotation: rot });
              return fit(
                subject.root,
                pose,
                subject.bones!,
                {
                  point: w.position,
                  rotation: w.rotation,
                  bend,
                  reach: "exact",
                  contact: fistSite.frame.position,
                },
                row.action,
              ).success;
            };
            const altRot = Rotation.aimPlane(
              up,
              { x: 0, y: 0, z: 1 },
              dirUnit,
              preferMedial ? downAxis : inwardAxis,
              0,
            );
            if (!fits(fistRot) && fits(altRot)) fistRot = altRot;
          }
          at.set(target, { position: frame.position, rotation: fistRot });
          continue;
        }
        if (!facing) {
          facing =
            Rotation.aimPlane(up, { x: 0, y: 0, z: 1 }, vertical, line, 0);
          turns.set(key, facing);
        }
        if (effector.type === "held" && effector.site !== undefined) {
          const socket = actor.side === "left" ? "gripLeft" : "gripRight";
          const hold = (context.custody ?? []).find((c) => c.prop === effector.prop &&
            c.carrier === actor.subject && c.site === socket && !c.moving &&
            c.interval.start <= start && c.interval.end >= end);
          const grip = hold &&
            context.rigs.get(actor.subject)?.sites.get(socket);
          const lipLocal = context.props.sites.get(effector.prop)?.get(
            effector.site,
          );
          if (hold && grip && lipLocal) {
            const wristToProp = Rigid.prepareCompose(grip.frame)(hold.frame);
            const wristInProp = Rigid.prepareLocalPoint(wristToProp)({
              x: 0,
              y: 0,
              z: 0,
            });
            const lipRadius = Math.hypot(
              lipLocal.position.x,
              lipLocal.position.z,
            );
            const wristRadius = Math.hypot(wristInProp.x, wristInProp.z);
            const roundHandle = context.props.participants?.get(effector.prop)?.affordances
              ?.some((a) => a.kind === "handle" && a.symmetry === "round");
            if (lipRadius > 0 && wristRadius > 0 &&
                (roundHandle ||
                  wristInProp.x * lipLocal.position.x + wristInProp.z * lipLocal.position.z > 0)) {
              // Keep the gripping hand directly on the holder's own side across any
              // round carry yaw, and touch the circular rim at frame.position.
              const dir = V.normalize(
                V.addScaled(line, vertical, -V.dot(line, vertical)),
              );
              const toward = actor === first ? dir : V.scale(dir, -1);
              const wYaw = Math.atan2(wristInProp.x, wristInProp.z) / Q.DEG2RAD;
              const propRotation = Q.multiply(
                facing,
                Q.prepareAxisAngle(up)(actor === first ? 180 - wYaw : -wYaw),
              );
              const propCenter = V.addScaled(
                V.addScaled(frame.position, vertical, -lipLocal.position.y),
                toward,
                -lipRadius,
              );
              at.set(
                target,
                Rigid.prepareCompose({ position: propCenter, rotation: propRotation })(
                  lipLocal,
                ),
              );
              continue;
            }
          }
        }
        at.set(target, {
          position: frame.position,
          rotation: actor === first
            ? facing
            : Q.multiply(facing, { x: 0, y: 1, z: 0, w: 0 }),
        });
        continue;
      }
      at.set(target, {
        position: frame.position,
        rotation: meetingPalm(
          frame.rotation,
          actor !== first,
          part.props.side,
          clasps ? context.rigs.get(actor.subject) : undefined,
        ),
      });
    }
  }
  for (const [key, pair] of pairs)
    if (pair.size !== 2) return motionFailure("motion.meeting", "timing", key,
      "two roles with identical contact times", "The other palm has no matching contact window.");
  return { success: true, value: frames };
}

function tagString(value: string): string {
  return `${value.length}:${value}`;
}

function tagOptionalNumber(value: number | undefined): string {
  if (value === undefined) return "u";
  return value === 0 ? "0" : String(value);
}

function tagValue(value: unknown): string {
  if (value === undefined) return "u";
  if (value === null) return "n";
  if (typeof value === "boolean") return value ? "t" : "f";
  if (typeof value === "number")
    return `d:${value === 0 ? "0" : String(value)}`;
  if (typeof value === "string") return `s:${tagString(value)}`;
  if (Array.isArray(value))
    return `a:${value.length}:[${value.map(tagValue).join(",")}]`;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((k) => record[k] !== undefined)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return `o:${keys.length}:{${keys.map((k) => `${tagString(k)}=${tagValue(record[k])}`).join(",")}}`;
}
