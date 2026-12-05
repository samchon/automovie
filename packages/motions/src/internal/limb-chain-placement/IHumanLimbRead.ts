import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbView } from "./IHumanLimbView";

/**
 * A limb's request as the fit reads it: on the records the chain reads
 * (`prepareHumanLimbView`), a left limb's in their mirror image, its goal carried into
 * the world; the whole pose admitted first.
 */
export interface IHumanLimbRead {
  /**
   * The records the chain reads.
   */
  view: IHumanLimbView;

  /**
   * Whether the limb is a left one, read in its mirror image.
   */
  left: boolean;

  /**
   * The records the chain is posed on, mirrored for a left limb.
   */
  image: IAutoMoviePose;

  /**
   * The fit's request toward the carried goal.
   */
  request: IAutoMovieFitChainToTargetProps;

  /**
   * Carry a replacement point from the image of the goal's frame to world.
   */
  place: (point: IAutoMovieVector3) => IAutoMovieVector3;
}
