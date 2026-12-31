import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * Whether a coordinate and others give each other their values, or it bounds the range of another, so that a whole
 * turn of it changes something.
 */
export function isCoupled(
  { coordinates, couplings }: Pick<IAutoMovieResolvedRig, "coordinates" | "couplings">,
  coordinate: number,
): boolean {
  return couplings.some((coupling): boolean => {
    switch (coupling.type) {
      case "sum":
        return coupling.coordinates.includes(coordinate) || coupling.times?.includes(coordinate) === true;
      case "table":
        return coupling.leader === coordinate || coupling.follower === coordinate;
      // A crank and a ball are where they were after a whole turn, and so is what follows them.
      case "rod":
      case "swing":
        return coupling.follower === coordinate;
      case "latch":
        return coupling.by === coordinate;
      // Its frames are where they were after a whole turn.
      case "loop":
        return false;
    }
  }) || coordinates.some(({ by }) => by?.coordinate === coordinate);
}
