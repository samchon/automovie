import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSharedCarry,
} from "@automovie/interface";

import {
  findHumanProp,
} from "../action-placement";
import { prepareReadHumanGrips } from "../human-contact-windows/prepareReadHumanGrips";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * Prove that a prop stays as placed until a film second
 * (`IAutoMovieMotionHumanPropReader.restsThrough`): its frame and every site
 * give the same values at every second up to and including it.
 *
 * A prop's frame (`HumanPerformanceHold`, `HumanPerformanceTether`) is its
 * placed frame until a layer moves it, and each layer moves it only from a
 * known second: a grip, worn or mounted span from its start, a flight from its
 * launch whether or not a hand held it (a kick), a shared carry from its
 * episode's start, a line whenever it is paid in, and an articulation writer
 * moves its sites from its start. After a writer ends its travel is clamped
 * at the endpoint, so a later interval can use that settled pose.
 * The author's own callbacks (motion, posed
 * sites, placed points) prove nothing. Every proof here reads what the frame
 * itself reads, so `true` makes a single read equal every sample; `false`
 * leaves the caller sampling as before.
 * Parameter self: The performance as placed now.
 * Parameter subject: The prop.
 * Returns: The reader of whether rest is proven through a film second.
 */
export function prepareHumanPerformanceRest(
  self: IHumanPerformanceState,
  subject: string,
): (t: number, from?: number) => boolean {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, subject);
  const prop: IAutoMovieMotionHumanProp | undefined = state?.prop;
  if (
    state === undefined ||
    prop === undefined ||
    prop.motion !== undefined ||
    prop.poseAt !== undefined ||
    prop.point !== undefined ||
    state.tethered.length !== 0
  )
    return (): boolean => false;
  const grips: ReturnType<typeof prepareReadHumanGrips> = prepareReadHumanGrips(
    self,
    subject,
  );
  return (t: number, from?: number): boolean => {
    if (from !== undefined && from > t) return false;
    if (
      grips().some(
        (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
          grip.start <= t,
      )
    )
      return false;
    // Every flight, swept or prepared, starts at one of these launches, each
    // its performer's action as placed: a read of them for the preparation
    // that traces its readers.
    for (const person of self.people)
      for (const segment of [...person.segments, ...person.overlays])
        for (const launch of segment.motion.launches)
          if (launch.prop === subject) {
            if (segment.offset + launch.time <= t) return false;
          }
    if (
      state.sharedCarry.some(
        (episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode): boolean =>
          episode.start < t,
      )
    )
      return false;
    return state
      .writers()
      .every(
        (writer: IAutoMovieMotionHumanPerformanceState.IWriter): boolean =>
          writer.start > t || (from !== undefined && writer.end <= from),
      );
  };
}
