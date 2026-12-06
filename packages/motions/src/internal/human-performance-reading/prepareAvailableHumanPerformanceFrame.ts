import type {
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  prepareAvailableHumanReadTime,
} from "../frame-composition/prepareAvailableHumanReadTime";
import type { IHumanFrame } from "./IHumanFrame";
import { prepareReadHumanFrame } from "../frame-composition/prepareReadHumanFrame";
import type { HumanPerformanceFrameReader } from "./HumanPerformanceFrameReader";
import type { HumanReadRefusalAxis } from "./HumanReadRefusalAxis";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** The displayed frame after any placement a time read demands. */
export function prepareAvailableHumanPerformanceFrame(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  axis?: HumanReadRefusalAxis,
  met?: number,
): HumanPerformanceFrameReader {
  const frame: HumanPerformanceFrameReader = prepareReadHumanFrame(person);
  if (axis === undefined) return frame;
  const cleared: (t: number) => number = prepareAvailableHumanReadTime(
    self,
    person,
    axis,
    met,
  );
  return (t, channels): IHumanFrame => frame(cleared(t), channels);
}
