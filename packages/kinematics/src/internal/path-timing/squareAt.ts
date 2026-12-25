import type { ITimingProfile } from "./ITimingProfile";
import { trackPiece } from "./trackPiece";

/** Squared rate of a profile at a place within it. */
export function squareAt(
  { places, squares }: ITimingProfile,
  place: number,
): number {
  const cell: number = trackPiece(places, place);
  const share: number = (place -
    places[cell]) /
    (places[cell +
    1] -
    places[cell]);
  return squares[cell] + share * (squares[cell + 1] - squares[cell]);
}
