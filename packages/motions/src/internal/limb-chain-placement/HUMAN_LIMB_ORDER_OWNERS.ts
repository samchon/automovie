import type { AutoMovieHumanLimb } from "@automovie/interface";

/**
 * The limbs, legs then arms, each with the names of its bones.
 */
const OWNERS: readonly { limb: AutoMovieHumanLimb; bones: RegExp }[] = [
  {
    limb: "leftLeg",
    bones: /^left.*(UpperLeg|LowerLeg|Foot|Toes|Hallux)/,
  },
  {
    limb: "rightLeg",
    bones: /^right.*(UpperLeg|LowerLeg|Foot|Toes|Hallux)/,
  },
  {
    limb: "leftArm",
    bones: /^left.*(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/,
  },
  {
    limb: "rightArm",
    bones: /^right.*(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/,
  },
];

export { OWNERS as HUMAN_LIMB_ORDER_OWNERS };
