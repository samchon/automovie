import type {
  AutoMovieBodyRegion,
  IAutoMovieActionCall,
} from "@automovie/interface";

/*
 * The body region a verb drives by default, when an action sets none.
 */
export const REGION_BY_VERB: Partial<
  Record<IAutoMovieActionCall["verb"], AutoMovieBodyRegion>
> = {
  locomote: "fullBody",
  gesture: "upperBody",
  reach: "upperBody",
  lookAt: "head",
  emote: "face",
};
