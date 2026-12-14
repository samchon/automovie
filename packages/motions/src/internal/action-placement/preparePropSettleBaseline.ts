import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IPropRead } from "../human-performance-aim/prepare-human-context/IPropRead";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IPropSettleBaseline } from "./IPropSettleBaseline";
import { findHumanProp } from "./index";

/**
 * Snapshot the placement-time prop interactions and carrying-person prefixes
 * for every prop read during placement. Returning `undefined` marks the action
 * ineligible for prop-based settle skipping.
 */
export function preparePropSettleBaseline(
  self: Pick<IHumanPerformanceState, "people" | "props" | "index">,
  reads: readonly IPropRead[],
  ownPerson: IAutoMovieMotionHumanSegment.IPerson,
  ownEntryTime: number,
  ownOffset: number,
  ownMotion: IAutoMovieMotionHumanPrepared,
): IPropSettleBaseline | undefined {
  if (reads.length === 0)
    return { staticOnly: true, sharedCarryCounts: [], interactors: [], people: [] };
  const sharedCarryCounts: number[] = [];
  const interactors: IPropSettleBaseline["interactors"][number][] = [];
  const trackedPeople: Map<IAutoMovieMotionHumanSegment.IPerson, number> = new Map();
  let allStatic: boolean = true;

  for (const read of reads) {
    if (read.dynamic) return undefined;
    const propState: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, read.subject);
    if (propState === undefined) return undefined;
    const { prop, driven, flying, tethered, sharedCarry } = propState;
    const maxTime: number = Math.max(read.maxFrameTime, read.maxStateTime);
    if (
      prop.soft !== undefined ||
      prop.worn !== undefined ||
      prop.mounted !== undefined ||
      (prop.tethers !== undefined && prop.tethers.length !== 0) ||
      tethered.length !== 0 ||
      (driven !== undefined && driven.spans().length !== 0) ||
      flying !== undefined
    )
      return undefined;
    if (
      prop.articulate !== undefined &&
      propState.writers().some((writer): boolean => writer.start <= maxTime)
    )
      return undefined;
    if (
      prop.fixed === true &&
      prop.motion === undefined &&
      prop.articulate === undefined &&
      prop.poseAt === undefined
    ) {
      sharedCarryCounts.push(sharedCarry.length);
      continue;
    }
    if (prop.motion !== undefined || prop.poseAt !== undefined)
      return undefined;
    allStatic = false;
    sharedCarryCounts.push(sharedCarry.length);
    if (hasOwnConflictingInteraction(ownOffset, ownMotion, read))
      return undefined;

    const matched: {
      readonly segment: IAutoMovieMotionHumanSegment;
      readonly motion: IAutoMovieMotionHumanPrepared;
      readonly offset: number;
      readonly end: number;
    }[] = [];
    let ownPersonInteracts: boolean = false;
    for (const person of self.people) {
      let personInteracts: boolean = false;
      for (const list of [person.segments, person.overlays]) {
        for (const segment of list) {
          const kind: "none" | "grip" | "opaque" = classifyInteraction(
            segment,
            read,
          );
          if (kind === "opaque") return undefined;
          if (kind === "grip") {
            matched.push({
              segment,
              motion: segment.motion,
              offset: segment.offset,
              end: segment.end,
            });
            personInteracts = true;
          }
        }
      }
      if (personInteracts) {
        if (person === ownPerson) ownPersonInteracts = true;
        const prior: number | undefined = trackedPeople.get(person);
        if (prior === undefined || maxTime > prior)
          trackedPeople.set(person, maxTime);
      }
    }
    // If this performer already held the prop and read its frame strictly after
    // entry, settlement could observe the action's own hand motion.
    if (ownPersonInteracts && read.maxFrameTime > ownEntryTime)
      return undefined;
    interactors.push({
      subject: read.subject,
      maxFrameTime: read.maxFrameTime,
      maxStateTime: read.maxStateTime,
      segments: matched,
    });
  }

  const people: IPropSettleBaseline["people"][number][] = [];
  for (const [person, maxTime] of trackedPeople) {
    const segments: IPropSettleBaseline["people"][number]["segments"][number][] = [];
    for (const segment of person.segments) {
      if (segment.entryTime <= maxTime)
        segments.push({
          segment,
          motion: segment.motion,
          transition: segment.transition,
          offset: segment.offset,
          end: segment.end,
          stopsLength: segment.stops.length,
        });
    }
    const overlays: IPropSettleBaseline["people"][number]["overlays"][number][] = [];
    for (const overlay of person.overlays) {
      if (overlay.entryTime <= maxTime)
        overlays.push({
          overlay,
          motion: overlay.motion,
          offset: overlay.offset,
          end: overlay.end,
        });
    }
    const holds: IPropSettleBaseline["people"][number]["holds"][number][] = [];
    for (const hold of person.holds) {
      if (hold.start <= maxTime)
        holds.push({
          prop: hold.prop,
          side: hold.side,
          start: hold.start,
          end: hold.end,
        });
    }
    people.push({
      person,
      maxTime,
      layersLength: person.layers.length,
      segments,
      overlays,
      holds,
    });
  }

  return { staticOnly: allStatic, sharedCarryCounts, interactors, people };
}

function hasOwnConflictingInteraction(
  offset: number,
  motion: IAutoMovieMotionHumanPrepared,
  read: IPropRead,
): boolean {
  const subject: string = read.subject;
  for (const launch of motion.launches)
    if (launch.prop === subject) return true;
  for (const track of motion.tracks)
    if (track.type === "prop" && track.prop === subject) return true;
  for (const drive of motion.drives)
    if (drive.prop === subject) return true;
  for (const mount of motion.mounts)
    if (mount.prop === subject || mount.onto === subject) return true;
  for (const wear of motion.wears)
    if (wear.prop === subject) return true;
  for (const contact of motion.contacts) {
    if (
      contact.kind !== "grip" ||
      contact.support.kind !== "prop" ||
      contact.support.subject !== subject
    )
      continue;
    if (offset + contact.start < read.maxFrameTime) return true;
  }
  for (const hold of motion.holds) {
    if (hold.prop !== subject) continue;
    if (offset + hold.start < read.maxFrameTime) return true;
  }
  return false;
}

function classifyInteraction(
  segment: IAutoMovieMotionHumanSegment,
  read: IPropRead,
): "none" | "grip" | "opaque" {
  const subject: string = read.subject;
  const maxFrame: number = read.maxFrameTime;
  const maxState: number = read.maxStateTime;
  const { offset, motion } = segment;
  for (const launch of motion.launches)
    if (launch.prop === subject) return "opaque";
  for (const track of motion.tracks)
    if (track.type === "prop" && track.prop === subject) return "opaque";
  for (const drive of motion.drives)
    if (drive.prop === subject) return "opaque";
  for (const mount of motion.mounts)
    if (mount.prop === subject || mount.onto === subject) return "opaque";
  for (const wear of motion.wears)
    if (wear.prop === subject) return "opaque";
  for (const contact of motion.contacts) {
    if (
      contact.kind !== "grip" ||
      contact.support.kind !== "prop" ||
      contact.support.subject !== subject
    )
      continue;
    const closeTime: number = offset + contact.start;
    if (closeTime < maxFrame || closeTime <= maxState) return "grip";
  }
  for (const hold of motion.holds) {
    if (hold.prop !== subject) continue;
    const closeTime: number = offset + hold.start;
    if (closeTime < maxFrame || closeTime <= maxState) return "grip";
  }
  return "none";
}
