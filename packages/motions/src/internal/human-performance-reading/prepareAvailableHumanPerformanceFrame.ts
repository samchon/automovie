import type {
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import {
  prepareAvailableHumanReadTime,
} from "../frame-composition/prepareAvailableHumanReadTime";
import { prepareReadHumanFrame } from "../frame-composition/prepareReadHumanFrame";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { HumanPerformanceFrameReader } from "./HumanPerformanceFrameReader";
import type { HumanReadRefusalAxis } from "./HumanReadRefusalAxis";
import type { IHumanFrame } from "./IHumanFrame";

/** The displayed frame after any placement a time read demands. */
export function prepareAvailableHumanPerformanceFrame(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  axis?: HumanReadRefusalAxis,
  met?: number,
): HumanPerformanceFrameReader {
  const frame: HumanPerformanceFrameReader = prepareReadHumanFrame(person);
  if (axis === undefined) return frame;
  const cleared: ReturnType<typeof prepareAvailableHumanReadTime> = prepareAvailableHumanReadTime(
    self,
    person,
    axis,
    met,
  );
  return (t: number, channels?: Parameters<HumanPerformanceFrameReader>[1]): IHumanFrame =>
    frame(requireHumanValidation(cleared(t)), channels);
}
