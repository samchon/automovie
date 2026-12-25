import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/** At how many turns the site of a frame fits alike, 1 for a frame that comes from none. */
export function placesOfSite(
  { bodies }: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): number {
  if (frame.type === "derived" || frame.site === -1) return 1;
  return bodies[frame.body]!.rig.rig.sites![frame.site]!.turns?.count ?? 1;
}
