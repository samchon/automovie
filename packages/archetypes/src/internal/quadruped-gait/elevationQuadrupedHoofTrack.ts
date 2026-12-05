import type { IAutoMovieGaitTable, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The swing height of a landmark gait: the toe raised to its coordinate along
 * the neutral cannon, measured above the neutral hoof endpoint.
 * Parameter chain: The limb's neutral joint points, model metres, from the top
 * joint to the hoof endpoint.
 * Parameter landmark: The gait's landmark elevation.
 * Parameter fore: Whether the limb is a fore.
 * Returns: Metres of swing clearance.
 */
export function elevationQuadrupedHoofTrack(
  chain: readonly IAutoMovieVector3[],
  landmark: IAutoMovieGaitTable.IPair,
  fore: boolean,
): number {
  const share: number = fore ? landmark.fore : landmark.hind;
  return chain[3]!.y + share * (chain[2]!.y - chain[3]!.y) - chain[4]!.y;
}
