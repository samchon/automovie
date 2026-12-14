import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IPropRead } from "../human-performance-aim/prepare-human-context/IPropRead";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IPropSettleBaseline } from "./IPropSettleBaseline";
import { findHumanProp } from "./index";

/**
 * Whether every prop read during placement is provably unchanged at every
 * read instant during settlement, so re-preparing the action would observe
 * identical prop frames and custody.
 */
export function isPropStaticForSettle(
  self: Pick<IHumanPerformanceState, "people" | "props" | "index">,
  reads: readonly IPropRead[],
  baseline?: IPropSettleBaseline,
  exclude?: IAutoMovieMotionHumanSegment,
): boolean {
  if (reads.length === 0) return true;
  if (baseline !== undefined) {
    if (baseline.staticOnly) {
      for (let i: number = 0; i < reads.length; ++i) {
        const read: IPropRead = reads[i]!;
        const propState: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
          findHumanProp(self, read.subject);
        if (
          propState === undefined ||
          (propState.driven !== undefined && propState.driven.spans().length !== 0) ||
          propState.flying !== undefined ||
          propState.tethered.length !== 0 ||
          propState.sharedCarry.length !== baseline.sharedCarryCounts[i]
        )
          return false;
      }
      return true;
    }
    for (let i: number = 0; i < reads.length; ++i) {
      const read: IPropRead = reads[i]!;
      const maxTime: number = Math.max(read.maxFrameTime, read.maxStateTime);
      const propState: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
        findHumanProp(self, read.subject);
      if (
        propState === undefined ||
        (propState.driven !== undefined && propState.driven.spans().length !== 0) ||
        propState.flying !== undefined ||
        propState.tethered.length !== 0 ||
        propState.sharedCarry.length !== baseline.sharedCarryCounts[i] ||
        (propState.prop.articulate !== undefined &&
          propState.writers().some((writer): boolean => writer.start <= maxTime))
      )
        return false;
    }
    for (const entry of baseline.interactors) {
      let seen: number = 0;
      const expected = entry.segments;
      for (const person of self.people) {
        for (const list of [person.segments, person.overlays]) {
          for (const segment of list) {
            if (segment === exclude) continue;
            if (!segmentInteracts(segment, entry.subject, entry.maxFrameTime, entry.maxStateTime))
              continue;
            const prior = expected[seen++];
            if (
              prior === undefined ||
              prior.segment !== segment ||
              prior.motion !== segment.motion ||
              prior.offset !== segment.offset ||
              prior.end !== segment.end
            )
              return false;
          }
        }
      }
      if (seen !== expected.length) return false;
    }
    for (const snap of baseline.people) {
      const { person, maxTime } = snap;
      if (person.layers.length !== snap.layersLength) return false;
      let segCount: number = 0;
      for (const segment of person.segments) {
        if (segment === exclude || segment.entryTime > maxTime) continue;
        const prior = snap.segments[segCount++];
        if (
          prior === undefined ||
          prior.segment !== segment ||
          prior.motion !== segment.motion ||
          prior.transition !== segment.transition ||
          prior.offset !== segment.offset ||
          prior.end !== segment.end ||
          prior.stopsLength !== segment.stops.length
        )
          return false;
      }
      if (segCount !== snap.segments.length) return false;
      let ovCount: number = 0;
      for (const overlay of person.overlays) {
        if (overlay === exclude || overlay.entryTime > maxTime) continue;
        const prior = snap.overlays[ovCount++];
        if (
          prior === undefined ||
          prior.overlay !== overlay ||
          prior.motion !== overlay.motion ||
          prior.offset !== overlay.offset ||
          prior.end !== overlay.end
        )
          return false;
      }
      if (ovCount !== snap.overlays.length) return false;
      let holdCount: number = 0;
      for (const hold of person.holds) {
        if (hold.start > maxTime) continue;
        const prior = snap.holds[holdCount++];
        if (
          prior === undefined ||
          prior.prop !== hold.prop ||
          prior.side !== hold.side ||
          prior.start !== hold.start ||
          Math.min(prior.end, maxTime) !== Math.min(hold.end, maxTime)
        )
          return false;
      }
      if (holdCount !== snap.holds.length) return false;
    }
    return true;
  }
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
  for (const segment of segments) {
    if (segmentInteracts(segment, read.subject, read.maxFrameTime, read.maxStateTime))
      return true;
  }
  return false;
}

function segmentInteracts(
  segment: IAutoMovieMotionHumanSegment,
  subject: string,
  maxFrame: number,
  maxState: number,
): boolean {
  const { offset, motion } = segment;
  for (const launch of motion.launches)
    if (launch.prop === subject) return true;
  for (const track of motion.tracks)
    if (track.type === "prop" && track.prop === subject) return true;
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
  return false;
}
