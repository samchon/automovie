import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IPropRead } from "../human-performance-aim/prepare-human-context/IPropRead";
import { gripSecond } from "../prop-custody/gripSecond";

/**
 * Visit each visible grip once per segment and subject, in performer order.
 * Each sweep examines the current segment data. An opaque writer or a rejected
 * grip invalidates the entire settle shortcut.
 */
export function visitPropInteractions(
  people: readonly IAutoMovieMotionHumanSegment.IPerson[],
  reads: readonly Pick<IPropRead, "subject" | "maxFrameTime" | "maxStateTime">[],
  exclude: IAutoMovieMotionHumanSegment | undefined,
  grip: (
    index: number,
    person: IAutoMovieMotionHumanSegment.IPerson,
    segment: IAutoMovieMotionHumanSegment,
  ) => boolean,
  own?: Pick<IAutoMovieMotionHumanSegment, "motion" | "offset" | "entryTime">,
): boolean {
  if (reads.length === 0) return true;
  const only: (typeof reads)[number] | undefined = reads.length === 1
    ? reads[0]
    : undefined;
  const indices: Map<string, number> | undefined = only === undefined
    ? new Map()
    : undefined;
  if (indices !== undefined) {
    for (let i: number = 0; i < reads.length; ++i)
      indices.set(reads[i]!.subject, i);
    // The context normally merges all reads of a subject before this sweep.
    if (indices.size !== reads.length) return false;
  }
  function index(subject: string): number | undefined {
    return only === undefined
      ? indices!.get(subject)
      : only.subject === subject
        ? 0
        : undefined;
  }

  // The action under construction can see its own future hand motion, but
  // never its own custody update. Any track on a read prop is a conflict.
  if (own !== undefined) {
    const { motion, offset } = own;
    for (const track of motion.tracks)
      if (track.type === "prop" && index(track.prop) !== undefined)
        return false;
    for (const contact of motion.contacts) {
      if (contact.kind !== "grip" || contact.support.kind !== "prop") continue;
      const i: number | undefined = index(contact.support.subject);
      if (i !== undefined &&
          Math.max(own.entryTime, offset + gripSecond(motion, contact.start)) < reads[i]!.maxFrameTime)
        return false;
    }
    for (const hold of motion.holds) {
      const i: number | undefined = index(hold.prop);
      if (i !== undefined &&
          (hold.caught?.at ??
            offset + gripSecond(motion, hold.start)) < reads[i]!.maxFrameTime)
        return false;
    }
    if (opaque(motion)) return false;
  }

  function opaque(motion: IAutoMovieMotionHumanSegment["motion"]): boolean {
    for (const launch of motion.launches)
      if (index(launch.prop) !== undefined) return true;
    for (const drive of motion.drives)
      if (index(drive.prop) !== undefined) return true;
    for (const mount of motion.mounts)
      if (index(mount.prop) !== undefined || index(mount.onto) !== undefined)
        return true;
    for (const wear of motion.wears)
      if (index(wear.prop) !== undefined) return true;
    return false;
  }

  const last: number[] = [];
  let ordinal: number = 0;
  for (const person of people) {
    for (const list of [person.segments, person.overlays]) {
      for (const segment of list) {
        if (segment === exclude) continue;
        ++ordinal;
        const { motion, offset } = segment;
        if (opaque(motion)) return false;
        // A prop track starts no earlier than its entered action.
        for (const track of motion.tracks) {
          if (track.type !== "prop") continue;
          const i: number | undefined = index(track.prop);
          if (i === undefined) continue;
          const read: (typeof reads)[number] = reads[i]!;
          if (Math.max(segment.entryTime, offset + track.start) <=
              Math.max(read.maxFrameTime, read.maxStateTime))
            return false;
        }
        for (const contact of motion.contacts) {
          if (contact.kind !== "grip" || contact.support.kind !== "prop")
            continue;
          const i: number | undefined = index(contact.support.subject);
          if (i === undefined || last[i] === ordinal) continue;
          const read: (typeof reads)[number] = reads[i]!;
          const close: number = Math.max(
            segment.entryTime,
            offset + gripSecond(motion, contact.start),
          );
          if (close < read.maxFrameTime || close <= read.maxStateTime) {
            last[i] = ordinal;
            if (!grip(i, person, segment)) return false;
          }
        }
        for (const hold of motion.holds) {
          const i: number | undefined = index(hold.prop);
          if (i === undefined || last[i] === ordinal) continue;
          const read: (typeof reads)[number] = reads[i]!;
          const close: number = hold.caught?.at ??
            offset + gripSecond(motion, hold.start);
          if (close < read.maxFrameTime || close <= read.maxStateTime) {
            last[i] = ordinal;
            if (!grip(i, person, segment)) return false;
          }
        }
      }
    }
  }
  return true;
}
