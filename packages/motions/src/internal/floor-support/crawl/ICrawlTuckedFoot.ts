import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IKneelFootKey } from "../kneeling/IKneelFootKey";

/*
 * The feet of a crawl on the knees: each tucked on its toes behind its knee
 * (`kneelKeys.tucked`), the crawl placed so the tucked feet are where the
 * standing feet roll onto their toes, and the roll that takes a standing foot
 * there without its toes sliding.
 */
/**
 * A foot tucked behind its knee, carried with the knee.
 */
export interface ICrawlTuckedFoot {
  /**
   * The foot, solved at the knee's nominal place.
   */
  foot: IKneelFootKey;

  /**
   * The toes' joint from the knee joint, world metres.
   */
  offset: IAutoMovieVector3;
}
