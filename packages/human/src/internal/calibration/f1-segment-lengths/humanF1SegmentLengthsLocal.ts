import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placing,
  IAutoMovieHumanF1SegmentLengths,
} from "@automovie/interface";

import { humanSegmentScalingSpread } from "../../kinematics/segment-scaling/humanSegmentScalingSpread";
import { HUMAN_F1_PLACING_POINTS } from "../../native-body/f1-placing/HUMAN_F1_PLACING_POINTS";
import { HUMAN_F1_SEGMENT_LENGTHS_TOES } from "./HUMAN_F1_SEGMENT_LENGTHS_TOES";
import { humanF1SegmentLengthsAxes } from "./humanF1SegmentLengthsAxes";
import { humanF1SegmentLengthsRatios } from "./humanF1SegmentLengthsRatios";

/**
 * A stored datum's local coordinates at a person's lengths: a datum of the hand or the foot spread with its segment, a digit's end by its
 * last bone's ratio (a toe's by the foot's length); every other datum as stored.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The limb law's `extremityFrames.local`, so paths ending in the hand, the foot and the digits follow their segments.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One branch per kind of segment.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An unknown datum is refused.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The stored local is borrowed at ratio one.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one point.
 */
export function humanF1SegmentLengthsLocal(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  name: string,
): AutoMovieVector3Tuple {
  const placed: IAutoMovieHumanF1Placing.IPlaced | undefined = HUMAN_F1_PLACING_POINTS[name];
  if (placed === undefined) throw new Error("f1 has no datum " + name);
  const k = humanF1SegmentLengthsRatios(fields);
  const { hand, foot } = humanF1SegmentLengthsAxes();
  if (placed.frame === "hand")
    return humanSegmentScalingSpread(
      hand[0],
      hand[1],
      k.handLength,
      k.handBreadth,
    )(placed.local);
  if (placed.frame === "foot")
    return humanSegmentScalingSpread(
      foot[0],
      foot[1],
      k.footLength,
      k.footBreadth,
    )(placed.local);
  // The crown follows the head's height along the trunk's path; the rest of the head is rigid (`AutoMovieHumanF1TrunkLength`).
  if (name === "axisCrown")
    return k.headHeight === 1
      ? placed.local
      : [placed.local[0], placed.local[1] * k.headHeight, placed.local[2]];
  const end: RegExpMatchArray | null = name.match(/^([a-z]+)End$/);
  if (end !== null && placed.frame.endsWith(".distal")) {
    const ratio: number = HUMAN_F1_SEGMENT_LENGTHS_TOES.includes(end[1]!)
      ? k.footLength
      : (k.phalanges[end[1]!]?.[2] ?? 1);
    return ratio === 1
      ? placed.local
      : AutoMovieEngineSolidVector.scale(placed.local, ratio);
  }
  return placed.local;
}
