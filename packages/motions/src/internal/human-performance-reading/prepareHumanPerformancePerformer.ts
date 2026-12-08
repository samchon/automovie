import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { HumanPerformanceFrameReader } from "./HumanPerformanceFrameReader";
import type { HumanReadRefusalAxis } from "./HumanReadRefusalAxis";
import { prepareAvailableHumanPerformanceFrame } from "./prepareAvailableHumanPerformanceFrame";
import { prepareHumanPerformanceFrameRoot } from "./prepareHumanPerformanceFrameRoot";
import { preparePlacedHumanPerformanceBones } from "./preparePlacedHumanPerformanceBones";

/** A resolved performer and the display every demand on them reads. */
export function prepareHumanPerformancePerformer(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  axis: HumanReadRefusalAxis,
  met: number | undefined,
  own?: IAutoMovieMotionHumanPerformerReader["prepareBones"],
): IAutoMovieMotionHumanPerformerReader {
  const { body }: IAutoMovieMotionHumanPerformer = person.performer;
  const frame: HumanPerformanceFrameReader = prepareAvailableHumanPerformanceFrame(
    self,
    person,
    axis,
    met,
  );
  return {
    body,
    dominance: person.dominance,
    prepareBones:
      own ??
      ((requested?: readonly AutoMovieHumanoidBone[]) =>
        preparePlacedHumanPerformanceBones(body, frame, requested)),
    root: prepareHumanPerformanceFrameRoot(frame),
    posture: (t: number): IAutoMovieMotionHumanPosture => frame(t).posture,
  };
}
