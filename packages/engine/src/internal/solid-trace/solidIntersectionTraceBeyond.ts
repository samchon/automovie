import type {
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

export function solidIntersectionTraceBeyond(
  surface: IAutoMovieSolidSurface,
  u: number,
): IAutoMovieResult<undefined> {
  /*
   * Current borrowed surface interval, without a cached copy.
   */
  const d: [number, number] | undefined = surface.domain;
  if (d === undefined || (u >= d[0] && u <= d[1]))
    return { success: true, value: undefined };
  return {
    success: false,
    reason: `${surface.name}'s u ${u} lies outside its layers ${d[0]} to ${d[1]}`,
  };
}
