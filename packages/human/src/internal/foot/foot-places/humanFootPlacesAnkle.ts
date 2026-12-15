import { HUMAN_FOOT_PLACES_ANKLE } from "./HUMAN_FOOT_PLACES_ANKLE";

/**
 * Scale the observed body-X ankle ratio by the caller's length.
 * FootInterim uses the result along its rotated axis; that basis transfer
 * and the skin-loop-to-joint transfer are placement assumptions.
 *
 * @param footLength The foot's length, mm.
 * @returns Estimated offset from the heel, mm, in the caller's chosen basis.
 */
export function humanFootPlacesAnkle(footLength: number): number {
  return HUMAN_FOOT_PLACES_ANKLE * footLength;
}
