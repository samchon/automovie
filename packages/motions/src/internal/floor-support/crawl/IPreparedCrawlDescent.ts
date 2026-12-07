import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFloorEntryStart } from "../IFloorEntryStart";
import { resolvePlantedCrawlFoot } from "./resolvePlantedCrawlFoot";

/*
 * The `down` of `crawl.plan`, built from what that plan prepared.
 */
/**
 * What `crawl.plan` prepared for its `down`.
 */
export interface IPreparedCrawlDescent {
  /**
   * The `entered` `crawl.plan` prepared.
   */
  entered: IFloorEntryStart["entered"];

  /**
   * The `body` `crawl.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The `standing` `crawl.plan` prepared.
   */
  standing: IFloorEntryStart["standing"];

  /**
   * The `context` `crawl.plan` prepared.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams>;

  /**
   * The `period` `crawl.plan` prepared.
   */
  period: number;

  /**
   * The `kneeling` `crawl.plan` prepared.
   */
  kneeling: (
    posture: IAutoMovieMotionHumanPosture,
    at: Readonly<Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3>>,
    level: number,
    back: number,
    lean: number,
    palms?: boolean,
  ) => IAutoMovieMotionHumanPosture;

  /**
   * The `print` `crawl.plan` prepared.
   */
  first: Readonly<Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3>>;

  /**
   * The `pitch` `crawl.plan` prepared.
   */
  pitch: number;

  /**
   * The `tucks` `crawl.plan` prepared.
   */
  tucks: ReturnType<typeof resolvePlantedCrawlFoot>["tucks"];

  /**
   * The `bear` `crawl.plan` prepared.
   */
  bear: boolean;
}
