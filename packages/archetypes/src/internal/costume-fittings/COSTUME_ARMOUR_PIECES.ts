import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import type { AssembleCostumeArmourSlot } from "./AssembleCostumeArmourSlot";

/**
 * The piece names each existing wearer socket can carry.
 */
export const COSTUME_ARMOUR_PIECES: Readonly<
  Record<AssembleCostumeArmourSlot, readonly AutoMovieArchetypeArmour.Kind[]>
> = {
  head: ["openHelmet", "closedHelmet", "brimmedHelmet"],
  chest: ["cuirass", "mail"],
  leftHand: ["gauntlet"],
  rightHand: ["gauntlet"],
  leftLowerArm: ["vambrace"],
  rightLowerArm: ["vambrace"],
  leftLowerLeg: ["greave"],
  rightLowerLeg: ["greave"],
};
