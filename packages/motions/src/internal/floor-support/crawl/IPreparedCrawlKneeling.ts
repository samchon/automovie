import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanSide,
} from "@automovie/interface";
import { resolvePlantedCrawlFoot } from "./resolvePlantedCrawlFoot";
import { prepareHumanFootAt } from "../../../posture/internal/prepareHumanFootAt";
import { prepareCrawlLaidPalms } from "./prepareCrawlLaidPalms";

/*
 * The `kneeling` of `crawl.plan`, built from what that plan prepared.
 */
/*
 * What `crawl.plan` prepared for its `kneeling`.
 */
export interface IPreparedCrawlKneeling {
  /*
   * The `m` `crawl.plan` prepared.
   */
  m: IAutoMovieMotionHumanBody["measure"];

  /*
   * The `frame` `crawl.plan` prepared.
   */
  frame: ReturnType<typeof resolvePlantedCrawlFoot>["frame"];

  /*
   * The `forward` `crawl.plan` prepared.
   */
  forward: IAutoMovieVector3;

  /*
   * The `nominal` `crawl.plan` prepared.
   */
  nominal: Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3>;

  /*
   * The `separation` `crawl.plan` prepared.
   */
  separation: number;

  /*
   * The `pitch` `crawl.plan` prepared.
   */
  pitch: number;

  /*
   * The `posed` `crawl.plan` prepared.
   */
  posed: (
    degrees: number,
  ) => (ratio: number, hike?: number) => IAutoMovieMotionHumanPosture;

  /*
   * The `rootFor` `crawl.plan` prepared.
   */
  rootFor: (
    tilted: IAutoMovieMotionHumanPosture,
    hips: IAutoMovieVector3,
  ) => IAutoMovieVector3;

  /*
   * The `tucks` `crawl.plan` prepared.
   */
  tucks: ReturnType<typeof resolvePlantedCrawlFoot>["tucks"];

  /*
   * The `placements` `crawl.plan` prepared.
   */
  placements: Record<
    AutoMovieHumanSide,
    ReturnType<ReturnType<typeof prepareHumanFootAt>>
  >;

  /*
   * The `footContacts` `crawl.plan` prepared.
   */
  footContacts: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /*
   * The `laid` `crawl.plan` prepared.
   */
  laid: ReturnType<typeof prepareCrawlLaidPalms>;
}
