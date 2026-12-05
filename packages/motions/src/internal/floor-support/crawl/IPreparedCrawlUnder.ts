import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
  AutoMovieHumanSide,
} from "@automovie/interface";

/*
 * The `under` of `crawl.plan`, built from what that plan prepared.
 */
/**
 * What `crawl.plan` prepared for its `under`.
 */
export interface IPreparedCrawlUnder {
  /**
   * The `local` `crawl.plan` prepared.
   */
  local: (bone: AutoMovieHumanoidBone) => IAutoMovieVector3;

  /**
   * The `wrists` `crawl.plan` prepared.
   */
  wrists: Record<AutoMovieHumanSide, IAutoMovieVector3>;
}
