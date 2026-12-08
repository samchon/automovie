import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";

import { createHumanMeetingDwellRange } from "./createHumanMeetingDwellRange";

/** Create a held or rebounding contact's skill-dependent duration. */
export function createHumanMeetingContactDwell(
  kind: "hold" | "rebound",
  key: string,
  novice: number,
  elite: number,
  source: IAutoMovieMotionHumanDefault.ISource,
): IAutoMovieMotionHumanMeeting.IKindDwell {
  return {
    type: kind,
    seconds: createHumanMeetingDwellRange(key, novice, elite, source),
  };
}
