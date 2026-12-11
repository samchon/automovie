import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import { HUMAN_GAPS } from "./HUMAN_GAPS";
import type { HumanGapMeasure as GapMeasure } from "./HumanGapMeasure";
import type { HumanGapRequest as GapRequest } from "./HumanGapRequest";
import { humanGapHandingReach as handingReach } from "./humanGapHandingReach";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * The gap of a request between two people.
 * Parameter request: A named gap or metres.
 * Parameter self: The approaching person.
 * Parameter other: The other person; the approaching person when absent (a prop
 * or point target).
 * Returns: Metres; positive.
 * When a metre request is not positive, or two
 * people's hands cannot meet ahead of their chests at the handover height.
 */
export function humanGap(
  request: GapRequest,
  self: Pick<IAutoMovieBodyMeasure, GapMeasure>,
  other: Pick<IAutoMovieBodyMeasure, GapMeasure> = self,
): number {
  if (typeof request === "number") {
    HumanMotionBound.above("at", request, 0, "m");
    return request;
  }
  switch (request) {
    case "intimate":
      return HUMAN_GAPS.intimate;
    case "faceToFace":
      return HUMAN_GAPS.faceToFace;
    case "personal":
      return HUMAN_GAPS.personal;
    case "fighting":
      return HUMAN_GAPS.fighting;
    case "social":
      return HUMAN_GAPS.social;
    case "handing":
      break;
  }
  const height: number =
    (self.waistHeight +
      self.chestHeight +
      other.waistHeight +
      other.chestHeight) /
    4;
  const meeting: number = handingReach(self, height) + handingReach(other, height);
  if (meeting <= 0)
    throw createHumanMotionAbort({
      kind: "reach",
      axis: "at",
      value: request,
      reason: `the two hands cannot meet ahead of the chests at a ${height.toFixed(3)} m handover height: their reaches sum to ${meeting.toFixed(3)} m`,
      fix: "give the gap in metres, or hand over between people whose arms reach that height",
    });
  return meeting;
}
