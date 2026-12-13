import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IPropRead } from "../human-performance-aim/prepare-human-context/IPropRead";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { findHumanProp } from "./index";

/**
 * Whether every prop read during placement is provably unchanged at every
 * read instant during settlement, so re-preparing the action would observe
 * identical prop frames and custody.
 */
export function isPropStaticForSettle(
  self: Pick<IHumanPerformanceState, "people" | "props" | "index">,
  reads: readonly IPropRead[],
): boolean {
  if (reads.length === 0) return true;
  for (const read of reads) {
    if (read.dynamic) return false;
    const propState: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, read.subject);
    if (propState === undefined) return false;
    const { prop, driven, flying } = propState;
    if (
      prop.soft !== undefined ||
      prop.worn !== undefined ||
      prop.mounted !== undefined ||
      (prop.tethers !== undefined && prop.tethers.length !== 0) ||
      driven !== undefined ||
      flying !== undefined
    )
      return false;
    if (
      prop.fixed === true &&
      prop.motion === undefined &&
      prop.articulate === undefined &&
      prop.poseAt === undefined
    )
      continue;
    if (prop.motion !== undefined || prop.articulate !== undefined || prop.poseAt !== undefined)
      return false;
    // Check whether any placed segment or overlay grips, holds, mounts, wears,
    // launches, or drives this prop at or before the instants read during placement.
    // A grip carries a prop strictly after its close instant, whereas custody
    // queries observe a grip at its close instant.
    for (const person of self.people) {
      if (
        hasPropInteraction(person.segments, read) ||
        hasPropInteraction(person.overlays, read)
      )
        return false;
    }
  }
  return true;
}

function hasPropInteraction(
  segments: readonly IAutoMovieMotionHumanSegment[],
  read: IPropRead,
): boolean {
  const subject: string = read.subject;
  const maxFrame: number = read.maxFrameTime;
  const maxState: number = read.maxStateTime;
  for (const segment of segments) {
    const { offset, motion } = segment;
    for (const launch of motion.launches)
      if (launch.prop === subject) return true;
    for (const drive of motion.drives)
      if (drive.prop === subject) return true;
    for (const contact of motion.contacts) {
      if (
        contact.kind !== "grip" ||
        contact.support.kind !== "prop" ||
        contact.support.subject !== subject
      )
        continue;
      const closeTime: number = offset + contact.start;
      if (closeTime < maxFrame || closeTime <= maxState) return true;
    }
    for (const hold of motion.holds) {
      if (hold.prop !== subject) continue;
      const closeTime: number = offset + hold.start;
      if (closeTime < maxFrame || closeTime <= maxState) return true;
    }
    for (const mount of motion.mounts) {
      if (mount.prop === subject || mount.onto === subject) return true;
    }
    for (const wear of motion.wears) {
      if (wear.prop === subject) return true;
    }
  }
  return false;
}
