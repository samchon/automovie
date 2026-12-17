import { HUMAN_FOOT_PLACES_FOREFOOT } from "./HUMAN_FOOT_PLACES_FOREFOOT";

/**
 * Scale the observed body-X dorsum profile by the caller's length,
 * linear between rows and held beyond them. Applying its station/value
 * ratios along a rotated axis is a modelling approximation.
 *
 * @param footLength The foot's length, mm.
 * @param share Source projected-span share from the heel, 0.6 to 0.9.
 * @returns Height above the floor, mm.
 */
export function humanFootPlacesDorsum(
  footLength: number,
  share: number,
): number {
  if (share <= HUMAN_FOOT_PLACES_FOREFOOT[0]!.share)
    return HUMAN_FOOT_PLACES_FOREFOOT[0]!.height *
    footLength;
  for (let i: number = 0; i + 1 < HUMAN_FOOT_PLACES_FOREFOOT.length; i++) {
    const a: { readonly share: number; readonly height: number } =
      HUMAN_FOOT_PLACES_FOREFOOT[i]!;
    const b: { readonly share: number; readonly height: number } =
      HUMAN_FOOT_PLACES_FOREFOOT[i + 1]!;
    if (share <= b.share)
      return (
        (a.height +
          ((share - a.share) / (b.share - a.share)) * (b.height - a.height)) *
        footLength
      );
  }
  return HUMAN_FOOT_PLACES_FOREFOOT[HUMAN_FOOT_PLACES_FOREFOOT.length -
    1]!.height *
    footLength;
}
