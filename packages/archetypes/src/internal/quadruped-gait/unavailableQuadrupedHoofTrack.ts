import type { IAutoMovieArchetypeError } from "@automovie/interface";
import type { QuadrupedHoofTrackTarget } from "./QuadrupedHoofTrackTarget";

/**
 * A hoof target whose foothold no authored surface covers: every read throws
 * the refusal kept when the foothold was prepared.
 */
export function unavailableQuadrupedHoofTrack(
  refusal: IAutoMovieArchetypeError,
): QuadrupedHoofTrackTarget {
  return (): never => {
    throw refusal;
  };
}
