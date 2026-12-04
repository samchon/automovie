import type { IAutoMovieHumanLegStations } from "@automovie/interface";

export function heightAt(
  bones: IAutoMovieHumanLegStations.IBones,
  segment: IAutoMovieHumanLegStations.Segment,
  share: number,
): number {
  const from: number = segment === "thigh" ? bones.hip : bones.knee;
  const to: number = segment === "thigh" ? bones.knee : bones.ankle;
  return from + share * (to - from);
}
