import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

/** Create the unscattered dwell range on the timing axis. */
export function createHumanMeetingDwellRange(
  key: string,
  novice: number,
  elite: number,
  source: IAutoMovieMotionHumanDefault.ISource,
): IAutoMovieMotionHumanVariation.IRange {
  return { key, novice, elite, unit: "s", source, axis: "timing" };
}
