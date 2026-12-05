import { HUMAN_FOOT_PLACES_FOREFOOT } from "./HUMAN_FOOT_PLACES_FOREFOOT";

/**
 * Scale the observed body-X dorsum profile by the caller's length,
 * linear between rows and held beyond them. Applying its station/value
 * ratios along a rotated axis is a modelling approximation.
 *
 * @param footLength The foot's length, mm.
 * @param share Source projected-span share from the heel, 0.6 to 0.9.
 * @returns Height above the floor, mm.
 *
 * @evidence contracts/common.md#principled-implementation Linearly interpolates the observed body-X-normalized heights and holds endpoint values, then scales by supplied length with any basis transfer left explicit.
 * @evidence contracts/common.md#clear-and-simple-design Reads the one source table directly without a duplicate spline or builder.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Makes no unsupported curvature, body-specific correction or newly observed row.
 * @evidence contracts/common.md#meaningful-documentation States station shares, floor datum, linear interpolation and endpoint holding.
 * @evidence contracts/performance.md#efficient-algorithms Scans at most four fixed rows with constant local storage and no allocation.
 * @evidence contracts/performance.md#reuse-equivalent-work Reads the shared immutable-by-type table directly; no geometry or result cache is created.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Locals retain only the module table during the call; the returned scalar owns no resource.
 */
export function humanFootPlacesDorsum(footLength: number, share: number): number {
  if (share <= HUMAN_FOOT_PLACES_FOREFOOT[0]!.share) return HUMAN_FOOT_PLACES_FOREFOOT[0]!.height * footLength;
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
  return HUMAN_FOOT_PLACES_FOREFOOT[HUMAN_FOOT_PLACES_FOREFOOT.length - 1]!.height * footLength;
}
