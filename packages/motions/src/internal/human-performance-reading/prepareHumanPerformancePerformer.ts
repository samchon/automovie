import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { readHumanPlacementBasis } from "../frame-composition/humanPlacementBasis";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { HumanPerformanceFrameReader } from "./HumanPerformanceFrameReader";
import type { HumanReadRefusalAxis } from "./HumanReadRefusalAxis";
import { prepareAvailableHumanPerformanceFrame } from "./prepareAvailableHumanPerformanceFrame";
import { prepareHumanPerformanceFrameRoot } from "./prepareHumanPerformanceFrameRoot";
import { preparePlacedHumanPerformanceBones } from "./preparePlacedHumanPerformanceBones";

const CARRIER_BONES: ReadonlySet<AutoMovieHumanoidBone> = new Set([
  "hips", "spine", "chest", "upperChest", "neck", "head",
]);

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
  const placedBasis: HumanPerformanceFrameReader = (t, channels) =>
    (self.resolving ? readHumanPlacementBasis(person, t) : undefined) ?? frame(t, channels);
  return {
    body,
    dominance: person.dominance,
    prepareBones:
      own ??
      ((requested?: readonly AutoMovieHumanoidBone[]) => preparePlacedHumanPerformanceBones(
        body,
        met !== undefined && requested !== undefined && requested.length !== 0 && requested.every((bone) => CARRIER_BONES.has(bone))
          ? placedBasis
          : frame,
        requested,
      )),
    root: prepareHumanPerformanceFrameRoot(frame),
    posture: (t: number): IAutoMovieMotionHumanPosture => frame(t).posture,
  };
}
