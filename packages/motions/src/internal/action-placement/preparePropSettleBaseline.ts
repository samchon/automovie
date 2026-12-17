import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IPropRead } from "../human-performance-aim/prepare-human-context/IPropRead";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IPropSettleBaseline } from "./IPropSettleBaseline";
import { findHumanProp } from "./index";
import { visitPropInteractions } from "./visitPropInteractions";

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
  type Interactor = IPropSettleBaseline["interactors"][number];
  const interactors: (Omit<Interactor, "segments"> & {
    segments: Interactor["segments"][number][];
  })[] = [];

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
      driven?.at(maxTime) !== undefined ||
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
    sharedCarryCounts.push(sharedCarry.length);

    interactors.push({
      subject: read.subject,
      maxFrameTime: read.maxFrameTime,
      maxStateTime: read.maxStateTime,
      segments: [],
    });
  }

  if (interactors.length === 0)
    return { staticOnly: true, sharedCarryCounts, interactors, people: [] };
  const trackedPeople: Map<IAutoMovieMotionHumanSegment.IPerson, number> = new Map();
  const eligible: boolean = visitPropInteractions(
    self.people,
    interactors,
    undefined,
    (
      i: number,
      person: IAutoMovieMotionHumanSegment.IPerson,
      segment: IAutoMovieMotionHumanSegment,
    ): boolean => {
      const read: (typeof interactors)[number] = interactors[i]!;
      // After entry this performer's hand can move the prop it already held.
      if (person === ownPerson && read.maxFrameTime > ownEntryTime)
        return false;
      read.segments.push({
        segment,
        motion: segment.motion,
        offset: segment.offset,
        end: segment.end,
      });
      const maxTime: number = Math.max(read.maxFrameTime, read.maxStateTime);
      const prior: number | undefined = trackedPeople.get(person);
      if (prior === undefined || maxTime > prior)
        trackedPeople.set(person, maxTime);
      return true;
    },
    { entryTime: ownEntryTime, offset: ownOffset, motion: ownMotion },
  );
  if (!eligible) return undefined;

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

  return { staticOnly: false, sharedCarryCounts, interactors, people };
}
