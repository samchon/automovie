import type { AutoMovieVector3Tuple, IAutoMovieHumanF1SegmentLengths, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanF1TrunkLength } from "../../../generation/AutoMovieHumanF1TrunkLength";
import { AutoMovieHumanSegmentScaling } from "../../../generation/AutoMovieHumanSegmentScaling";
import { HUMAN_F1_FINGERS } from "../AutoMovieHumanF1SegmentLengthsData";

import { stand } from "./stand";
import { elbow } from "./elbow";
import { TOES } from "./TOES";
import { axes } from "./axes";
import { ratios } from "./ratios";

export function chain(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  base: readonly IAutoMovieHumanSegmentJoint[] = AutoMovieHumanF1Placing.CHAIN,
): readonly IAutoMovieHumanSegmentJoint[] {
  const k = ratios(fields);
  const { hand, foot } = axes();
  const spreadHand: AutoMovieHumanSegmentScaling.IOffset = {
    type: "offset",
    transform: AutoMovieHumanSegmentScaling.spread(
      hand[0],
      hand[1],
      k.handLength,
      k.handBreadth,
    ),
  };
  const spreadFoot: AutoMovieHumanSegmentScaling.IOffset = {
    type: "offset",
    transform: AutoMovieHumanSegmentScaling.spread(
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
            elbow(offset, length),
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
            AutoMovieHumanF1TrunkLength.offset(segment, offset, length),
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
    else if (digit !== undefined && TOES.includes(digit) && part === "distal")
      scales.set(j.name, uniform(k.footLength));
  }
  // The thorax's children below suprasternale ride the trunk's wall, not suprasternale (`AutoMovieHumanF1TrunkLength.carry`), and the
  // whole figure stands on the floor (`stand`).
  return stand(
    AutoMovieHumanF1TrunkLength.carry(
      AutoMovieHumanSegmentScaling.chain(base, scales),
    ),
  );
}

/*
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
