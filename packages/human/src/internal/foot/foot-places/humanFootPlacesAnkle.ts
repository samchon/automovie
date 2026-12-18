import { HUMAN_FOOT_PLACES_ANKLE } from "./HUMAN_FOOT_PLACES_ANKLE";

/**
 * The ankle joint's offset from the heel along the foot.
 *
 * @param footLength The foot's length, mm.
 * @returns The offset from the heel, mm.
 */
export function humanFootPlacesAnkle(footLength: number): number {
  return HUMAN_FOOT_PLACES_ANKLE * footLength;
}
