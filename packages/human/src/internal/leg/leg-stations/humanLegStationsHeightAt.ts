import type { IAutoMovieHumanLegStations } from "@automovie/interface";

/**
 * The height of a landmark on a bone.
 *
 * @param bones The joints' heights.
 * @param segment The thigh runs from the hip centre (share 0) to the knee
 *   centre (1), the shank from the knee centre (0) to the ankle centre (1).
 * @param share Share of the bone's length; a share outside 0 to 1 extends it.
 * @returns Height of the point on the bone line, mm.
 */
export function humanLegStationsHeightAt(
  bones: IAutoMovieHumanLegStations.IBones,
  segment: IAutoMovieHumanLegStations.Segment,
  share: number,
): number {
  const from: number = segment === "thigh" ? bones.hip : bones.knee;
  const to: number = segment === "thigh" ? bones.knee : bones.ankle;
  return from + share * (to - from);
}
