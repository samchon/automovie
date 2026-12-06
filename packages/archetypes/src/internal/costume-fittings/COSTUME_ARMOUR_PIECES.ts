import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import type { AssembleCostumeArmourSlot } from "./AssembleCostumeArmourSlot";
import { COSTUME_HELMET_KINDS } from "./COSTUME_HELMET_KINDS";

/**
 * The piece names each existing wearer socket can carry.
 */
export const COSTUME_ARMOUR_PIECES: Readonly<
  Record<AssembleCostumeArmourSlot, readonly AutoMovieArchetypeArmour.Kind[]>
> = {
  head: COSTUME_HELMET_KINDS,
  chest: ["cuirass", "mail"],
  leftHand: ["gauntlet"],
  rightHand: ["gauntlet"],
  leftLowerArm: ["vambrace"],
  rightLowerArm: ["vambrace"],
  leftLowerLeg: ["greave"],
  rightLowerLeg: ["greave"],
};
