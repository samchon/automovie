import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IPropRead } from "../human-performance-aim/prepare-human-context/IPropRead";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IPropSettleBaseline } from "./IPropSettleBaseline";
import { findHumanProp } from "./index";
import { visitPropInteractions } from "./visitPropInteractions";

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
  if (
    baseline !== undefined &&
    baseline.sharedCarryCounts.length !== reads.length
  )
    return false;
  if (reads.length === 0) return true;
  if (baseline !== undefined) {
    if (baseline.staticOnly) {
      for (let i: number = 0; i < reads.length; ++i) {
        const read: IPropRead = reads[i]!;
        const propState: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
          findHumanProp(self, read.subject);
        if (
          read.dynamic ||
          propState === undefined ||
          propState.prop.fixed !== true ||
          propState.prop.motion !== undefined ||
          propState.prop.poseAt !== undefined ||
          propState.prop.articulate !== undefined ||
          (propState.driven !== undefined &&
            propState.driven.spans().length !== 0) ||
          propState.flying !== undefined ||
          propState.tethered.length !== 0 ||
          propState.sharedCarry.length !== baseline.sharedCarryCounts[i]
        )
          return false;
      }
      return true;
    }
    let movableIndex: number = 0;
    for (let i: number = 0; i < reads.length; ++i) {
      const read: IPropRead = reads[i]!;
      const maxTime: number = Math.max(read.maxFrameTime, read.maxStateTime);
      const propState: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
        findHumanProp(self, read.subject);
      if (
        read.dynamic ||
        propState === undefined ||
        propState.prop.motion !== undefined ||
        propState.prop.poseAt !== undefined ||
        propState.driven?.at(maxTime) !== undefined ||
        propState.flying !== undefined ||
        propState.tethered.length !== 0 ||
        propState.sharedCarry.length !== baseline.sharedCarryCounts[i] ||
        (propState.prop.articulate !== undefined &&
          propState.writers().some((writer): boolean => writer.start <= maxTime))
      )
        return false;
      if (
        propState.prop.fixed === true &&
        propState.prop.articulate === undefined
      )
        continue;
      // A retained reader can extend its coverage after the baseline was taken.
      const prior: IPropSettleBaseline["interactors"][number] | undefined =
        baseline.interactors[movableIndex++];
      if (
        prior === undefined ||
        prior.subject !== read.subject ||
        prior.maxFrameTime !== read.maxFrameTime ||
        prior.maxStateTime !== read.maxStateTime
      )
        return false;
    }
    if (movableIndex !== baseline.interactors.length) return false;
    const seen: number[] = [];
    const unchanged: boolean = visitPropInteractions(
      self.people,
      baseline.interactors,
      exclude,
      (
        i: number,
        _person: IAutoMovieMotionHumanSegment.IPerson,
        segment: IAutoMovieMotionHumanSegment,
      ): boolean => {
        const cursor: number = seen[i] ?? 0;
        const prior: IPropSettleBaseline["interactors"][number]["segments"][number] | undefined =
          baseline.interactors[i]!.segments[cursor];
        seen[i] = cursor + 1;
        return prior !== undefined &&
          prior.segment === segment &&
          prior.motion === segment.motion &&
          prior.offset === segment.offset &&
          prior.end === segment.end;
      },
    );
    if (!unchanged) return false;
    for (let i: number = 0; i < baseline.interactors.length; ++i)
      if ((seen[i] ??
        0) !== baseline.interactors[i]!.segments.length)
        return false;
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
  const movable: IPropRead[] = [];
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
    if (
      prop.motion !== undefined ||
      prop.articulate !== undefined ||
      prop.poseAt !== undefined
    )
      return false;
    movable.push(read);
  }
  return visitPropInteractions(
    self.people,
    movable,
    undefined,
    (): boolean => false,
  );
}
