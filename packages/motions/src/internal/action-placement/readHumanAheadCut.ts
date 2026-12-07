import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { readHumanPlaying } from "../instrument-performance/readHumanPlaying";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import {
  findHumanPerson,
} from "./index";

/**
 * How the composition cuts an action into the performer's next one, with
 * what that one plants; none when it is not cut at its own event or share.
 */
export function readHumanAheadCut(
  self: IHumanPerformanceState,
  intent: IAutoMovieIntent,
  ordinal: number,
): IAutoMovieMotionHumanActionContext.ICut | undefined {
  const until: IAutoMovieIntent.IUntil | undefined = intent.until;
  if (until === undefined || (until.type !== "share" && until.type !== "event"))
    return undefined;
  const next: IAutoMovieIntent | undefined = findHumanPerson(
    self,
    intent.subject,
  )?.intended[ordinal + 1];
  const plant: IAutoMovieMotionHumanActionContext.IPlant | undefined =
    next === undefined ? undefined : readHumanPlaying(next).plant;
  return {
    ...(until.type === "event"
      ? { event: until.event }
      : { ratio: until.ratio }),
    ...(plant === undefined ? {} : { plant }),
  };
}
