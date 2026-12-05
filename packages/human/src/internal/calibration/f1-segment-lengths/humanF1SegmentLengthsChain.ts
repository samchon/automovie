import type { AutoMovieVector3Tuple, IAutoMovieHumanF1SegmentLengths, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import type { AutoMovieHumanSegmentScaling } from "../../../generation/AutoMovieHumanSegmentScaling";
import { HUMAN_F1_FINGERS } from "../f1-segment-lengths-data/HUMAN_F1_FINGERS";
import { HUMAN_F1_PLACING_CHAIN } from "../../native-body/f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_F1_SEGMENT_LENGTHS_TOES } from "./HUMAN_F1_SEGMENT_LENGTHS_TOES";
import { humanF1SegmentLengthsAxes } from "./humanF1SegmentLengthsAxes";
import { humanF1SegmentLengthsElbow } from "./humanF1SegmentLengthsElbow";
import { humanF1SegmentLengthsRatios } from "./humanF1SegmentLengthsRatios";
import { humanF1SegmentLengthsStand } from "./humanF1SegmentLengthsStand";
import { humanF1TrunkLengthCarry } from "../../trunk/f1-trunk-length/humanF1TrunkLengthCarry";
import { humanF1TrunkLengthOffset } from "../../trunk/f1-trunk-length/humanF1TrunkLengthOffset";
import { humanSegmentScalingChain } from "../../kinematics/segment-scaling/humanSegmentScalingChain";
import { humanSegmentScalingSpread } from "../../kinematics/segment-scaling/humanSegmentScalingSpread";


/**
 * The chain at a person's lengths: each long bone's far joint scaled by its length's ratio, the digits' and toes' first joints and the
 * datums stored in the hand and the foot scaled along and across them, each finger's later joints by its bones' ratios and each toe's
 * by the foot's length. The trunk's and the neck's lengths move suprasternale and the head along the trunk's path, and the thorax's
 * children below suprasternale follow the trunk's material map (`AutoMovieHumanF1TrunkLength`). The pelvis then stands the figure on
 * the floor (`stand`). f1's lengths return the stored chain itself.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The limb law's chain: a segment's length moves its far joint along the segment; the hand's and the foot's spread their children by along and across ratios.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One scale table handed to the shared chain edit.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Nonpositive lengths are refused by the edit; rotations are never touched.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the chain's length.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work An unchanged person borrows the stored chain.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns the stored chain or one edited array.
 */
export function humanF1SegmentLengthsChain(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  base: readonly IAutoMovieHumanSegmentJoint[] = HUMAN_F1_PLACING_CHAIN,
): readonly IAutoMovieHumanSegmentJoint[] {
  const k = humanF1SegmentLengthsRatios(fields);
  const { hand, foot } = humanF1SegmentLengthsAxes();
  const spreadHand: AutoMovieHumanSegmentScaling.IOffset = {
    type: "offset",
    transform: humanSegmentScalingSpread(
      hand[0],
      hand[1],
      k.handLength,
      k.handBreadth,
    ),
  };
  const spreadFoot: AutoMovieHumanSegmentScaling.IOffset = {
    type: "offset",
    transform: humanSegmentScalingSpread(
      foot[0],
      foot[1],
      k.footLength,
      k.footBreadth,
    ),
  };
  function uniform(ratio: number): AutoMovieHumanSegmentScaling.IUniform {
    return { type: "uniform", ratio };
  }
  // The upper arm moves the elbow along the arm path's run from its shoulder turn, not along the humerus (`elbow`).
  function upper(ratio: number, length: number): AutoMovieHumanSegmentScaling.IScale {
    return ratio === 1
      ? uniform(1)
      : {
          type: "offset",
          transform: (offset: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
            humanF1SegmentLengthsElbow(offset, length),
        };
  }
  // A trunk length moves its far origin along the trunk's path (`AutoMovieHumanF1TrunkLength.offset`).
  function trunk(
    segment: "thorax" | "head",
    ratio: number,
    length: number,
  ): AutoMovieHumanSegmentScaling.IScale {
    return ratio === 1
      ? uniform(1)
      : {
          type: "offset",
          transform: (offset: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
            humanF1TrunkLengthOffset(segment, offset, length),
        };
  }
  const scales: Map<string, AutoMovieHumanSegmentScaling.IScale> = new Map<string, AutoMovieHumanSegmentScaling.IScale>(
    [
      ["forearm", upper(k.upperArm, fields.upperArm)],
      ["hand", uniform(k.forearm)],
      ["tibia", uniform(k.thigh)],
      ["foot", uniform(k.shank)],
      ["thorax", trunk("thorax", k.pelvisToThorax, fields.pelvisToThorax)],
      ["head", trunk("head", k.thoraxToHead, fields.thoraxToHead)],
    ],
  );

  // A joint whose parent is the hand or the foot is spread with it, before any bone ratio of its own name (the limb law's order).
  for (const j of base) {
    const later: [string, number] | null = bone(j.name);
    const [digit, part] = j.name.split(".");
    if (j.parent === "hand") scales.set(j.name, spreadHand);
    else if (j.parent === "foot") scales.set(j.name, spreadFoot);
    else if (later !== null)
      scales.set(j.name, uniform(k.phalanges[later[0]]![later[1]]!));
    else if (digit !== undefined && HUMAN_F1_SEGMENT_LENGTHS_TOES.includes(digit) && part === "distal")
      scales.set(j.name, uniform(k.footLength));
  }
  // The thorax's children below suprasternale ride the trunk's wall, not suprasternale (`AutoMovieHumanF1TrunkLength.carry`), and the
  // whole figure stands on the floor (`stand`).
  return humanF1SegmentLengthsStand(
    humanF1TrunkLengthCarry(
      humanSegmentScalingChain(base, scales),
    ),
  );
}

/**
 * The digits' later joints: a finger's middle and distal, the thumb's proximal and distal, by bone index.
 */
function bone(name: string): [string, number] | null {
  const [digit, part] = name.split(".");
  if (
    digit === undefined ||
    part === undefined ||
    !HUMAN_F1_FINGERS.includes(digit)
  )
    return null;
  if (digit === "thumb")
    return part === "proximal"
      ? [digit, 0]
      : part === "distal"
        ? [digit, 1]
        : null;
  return part === "middle"
    ? [digit, 0]
    : part === "distal"
      ? [digit, 1]
      : null;
}
