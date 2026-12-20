import {
  AutoMovieGeometryQuaternion as Q,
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
import { motionFailure } from "../motion/motionFailure";
import { goalFrame } from "./goalFrame";
import type { IGoalContext } from "./IGoalContext";
import type { MeetingFrames } from "./MeetingFrames";

export function prepareMeetings(
  context: IGoalContext,
  actions: readonly IHumanAction[],
): IAutoMovieResult<MeetingFrames, IAutoMovieCompilerFinding, null> {
  const pairs = new Map<string, Map<string, Frame>>();
  const frames = new Map<number, Map<Meeting, Frame>>();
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
      if ((!offer && meeting.kind !== "highFive") || target.contact === "elbow" || meeting.prop !== undefined ||
          !meeting.at || (stage.goal.track === "live" && meeting.at.type !== "world"))
        return motionFailure("motion.meeting", "service", meeting.kind, "an authored high-five or hand offer frame",
          "The meeting has no supported placement law or measured height bands.", [row.action, role]);
      const [first, second] = meeting.roles;
      if (!first || !second || meeting.roles.length !== 2 || first.subject === second.subject ||
          first.name === second.name || (role !== first.name && role !== second.name))
        return motionFailure("motion.meeting", "reference", role, "two distinct meeting roles",
          "The meeting does not identify two participants.", [row.action, role]);
      const actor = first.name === role ? first : second;
      if (actor.subject !== row.performer || (row.role !== null && row.role !== role) ||
          actor.side !== part.props.side || effector.type !== "hand" || effector.side !== actor.side ||
          (effector.surface ?? "palm") !== "palm" || align === "contact" || offset || (!offer && !stage.touch))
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
      if (meeting.at.type === "world") frame = meeting.at.transform;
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
      const key = JSON.stringify([meeting.roles.map(({ name, subject, side }) => [name, subject, side]), start, end]);
      const pair = pairs.get(key) ?? new Map<string, Frame>();
      const reference = pair.values().next().value;
      const sign = reference && Q.dot(reference.rotation, rotation) < 0 ? -1 : 1;
      if (pair.has(role) || (reference && (!V.equals(reference.position, frame.position) ||
          reference.rotation.x !== sign * rotation.x || reference.rotation.y !== sign * rotation.y ||
          reference.rotation.z !== sign * rotation.z || reference.rotation.w !== sign * rotation.w)))
        return motionFailure("motion.meeting", "conflict", role, "one shared high-five placement",
          "A role is repeated or the two placements disagree.", [row.action, role]);
      pair.set(role, frame);
      pairs.set(key, pair);
      // A repeated declaration may reach a different place on each occurrence.
      at.set(target, role === first.name ? frame : {
        position: frame.position,
        rotation: Q.multiply(frame.rotation, { x: 0, y: 0, z: 1, w: 0 }),
      });
    }
  }
  for (const [key, pair] of pairs)
    if (pair.size !== 2) return motionFailure("motion.meeting", "timing", key,
      "two roles with identical contact times", "The other palm has no matching contact window.");
  return { success: true, value: frames };
}
