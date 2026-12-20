import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTargetMeeting as Meeting,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";

export function prepareMeetings(
  actions: readonly IHumanAction[],
): IAutoMovieResult<ReadonlyMap<Meeting, Frame>, IAutoMovieCompilerFinding, null> {
  const pairs = new Map<string, Map<string, Frame>>();
  const frames = new Map<Meeting, Frame>();
  for (const { row, parts } of actions) for (const part of parts) {
    if (part.type !== "reachArm") continue;
    for (const stage of part.props.stages) {
      if (stage.type !== "goal" || stage.goal.target.type !== "meeting") continue;
      const { target, effector, align, offset } = stage.goal;
      const { meeting, role } = target;
      if (meeting.kind !== "highFive" || target.contact === "elbow" || meeting.prop !== undefined ||
          meeting.at?.type !== "world")
        return motionFailure("motion.meeting", "service", meeting.kind, "an authored high-five world frame",
          "The meeting has no supported placement law or measured height bands.", [row.action, role]);
      const [first, second] = meeting.roles;
      if (!first || !second || meeting.roles.length !== 2 || first.subject === second.subject ||
          first.name === second.name || (role !== first.name && role !== second.name))
        return motionFailure("motion.meeting", "reference", role, "two distinct high-five roles",
          "The meeting does not identify two participants.", [row.action, role]);
      const actor = first.name === role ? first : second;
      if (actor.subject !== row.performer || (row.role !== null && row.role !== role) ||
          actor.side !== part.props.side || effector.type !== "hand" || effector.side !== actor.side ||
          (effector.surface ?? "palm") !== "palm" || align === "contact" || offset || !stage.touch)
        return motionFailure("motion.meeting", "conflict", role, "the named palm on its own role frame",
          "The high-five role, performer, hand or contact alignment differs.", [row.action, role]);
      const start = row.instants.find((item) => item.name === stage.start)?.filmSecond;
      const end = stage.end === undefined ? row.interval.end :
        row.instants.find((item) => item.name === stage.end)?.filmSecond;
      if (start === undefined || end === undefined || start > end || end > row.interval.end)
        return motionFailure("motion.meeting", "timing", role, "a complete contact window",
          "A high five requires both arrival and separation.", [row.action, role]);
      const key = JSON.stringify([meeting.roles.map(({ name, subject, side }) => [name, subject, side]), start, end]);
      const pair = pairs.get(key) ?? new Map<string, Frame>();
      const frame = meeting.at.transform;
      const reference = pair.values().next().value;
      if (pair.has(role) || (reference && (!V.equals(reference.position, frame.position) ||
          reference.rotation.x !== frame.rotation.x || reference.rotation.y !== frame.rotation.y ||
          reference.rotation.z !== frame.rotation.z || reference.rotation.w !== frame.rotation.w)))
        return motionFailure("motion.meeting", "conflict", role, "one shared high-five placement",
          "A role is repeated or the two placements disagree.", [row.action, role]);
      pair.set(role, frame);
      pairs.set(key, pair);
      frames.set(target, role === first.name ? frame : {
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
