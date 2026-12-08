import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The `nominal` of `crawl.plan`, built from what that plan prepared.
 */
/**
 * What `crawl.plan` prepared for its `nominal`.
 */
export interface IPreparedCrawlNominal {
  /**
   * The `under` `crawl.plan` prepared.
   */
  under: (side: AutoMovieHumanSide) => IAutoMovieVector3;

  /**
   * The `local` `crawl.plan` prepared.
   */
  local: (bone: AutoMovieHumanoidBone) => IAutoMovieVector3;

  /**
   * The `knee` `crawl.plan` prepared.
   */
  knee: number;
}
