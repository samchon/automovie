import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanProxemics,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_GAPS } from "./HUMAN_GAPS";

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
    AutoMovieMotionHumanRefusal.Bound.above("at", request, 0, "m");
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
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "at",
      value: request,
      reason: `the two hands cannot meet ahead of the chests at a ${height.toFixed(3)} m handover height: their reaches sum to ${meeting.toFixed(3)} m`,
      fix: "give the gap in metres, or hand over between people whose arms reach that height",
    });
  return meeting;
}

/**
 * Elbow flexion at a handover, degrees (provisional).
 */
const HANDING_ELBOW: number = 35;

/**
 * The horizontal reach from the front of the chest to the palm when the elbow
 * is flexed by `HANDING_ELBOW` and the palm is at a height.
 *
 * The shoulder-to-palm distance follows the law of cosines over the upper arm
 * and the forearm plus 0.4 of the hand (the palm's centre), at the interior
 * elbow angle `180 - flexion`; its horizontal share at the height difference
 * is reduced by half the chest depth, the shoulder joint's distance behind
 * the chest's front.
 * Parameter measure: The person.
 * Parameter height: The palm's height, metres.
 * Returns: Metres, possibly negative when the palm cannot reach that height
 * ahead.
 */
function handingReach(
  measure: Pick<IAutoMovieBodyMeasure, ReachMeasure>,
  height: number,
): number {
  const a: number = measure.upperArm;
  const b: number = measure.forearm + 0.4 * measure.hand;
  const flexion: number = (HANDING_ELBOW * Math.PI) / 180;
  const d: number = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(flexion));
  const dy: number = measure.shoulderHeight - height;
  return Math.sqrt(Math.max(0, d * d - dy * dy)) - measure.chestDepth / 2;
}

/**
 * The alternatives of `GapRequest`'s site.
 */
type GapRequest = IAutoMovieMotionHumanProxemics.Band | number;

/**
 * The measures a handing reach reads.
 */
type ReachMeasure =
  | "upperArm"
  | "forearm"
  | "hand"
  | "shoulderHeight"
  | "chestDepth";

/**
 * The measures a handing gap reads: a reach's and the handover heights.
 */
type GapMeasure = ReachMeasure | "waistHeight" | "chestHeight";
