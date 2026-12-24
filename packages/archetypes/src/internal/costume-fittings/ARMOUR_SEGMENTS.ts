import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/**
 * The bone a limb piece covers on either side, and the wearer's measures that
 * give its length and the radius it closes round.
 *
 * The cuff of a hand's piece closes round the forearm.
 */
export const ARMOUR_SEGMENTS = {
  hand: { bone: "Hand", length: "hand", radius: "forearmRadius" },
  lowerArm: { bone: "LowerArm", length: "forearm", radius: "forearmRadius" },
  upperArm: { bone: "UpperArm", length: "upperArm", radius: "upperArmRadius" },
  lowerLeg: { bone: "LowerLeg", length: "shank", radius: "shankRadius" },
  upperLeg: { bone: "UpperLeg", length: "thigh", radius: "thighRadius" },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeArmour.Segment,
    {
      bone: string;
      length: AutoMovieArchetypeArmour.Dimension;
      radius: AutoMovieArchetypeArmour.Dimension;
    }
  >
>;
