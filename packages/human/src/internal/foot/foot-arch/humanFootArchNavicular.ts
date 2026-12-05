import { HUMAN_FOOT_ARCH_NAVICULAR_OVER_FOOT_LENGTH } from "./HUMAN_FOOT_ARCH_NAVICULAR_OVER_FOOT_LENGTH";

/**
 * The navicular's height, the medial arch's knot, standing.
 *
 * @param footLength The foot's length, mm.
 * @returns Height above the floor, mm.
 */
export function humanFootArchNavicular(footLength: number): number {
  return HUMAN_FOOT_ARCH_NAVICULAR_OVER_FOOT_LENGTH * footLength;
}
