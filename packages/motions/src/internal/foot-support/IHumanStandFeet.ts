import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandFoot } from "./IHumanStandFoot";

/**
 * A quiet stance's feet from its entry, as data.
 */
export interface IHumanStandFeet extends Record<
  AutoMovieHumanSide,
  IHumanStandFoot
> {
  /**
   * The stance's heading, degrees.
   */
  yaw: number;

  /**
   * The ankles once settled, world metres.
   */
  flat: Record<AutoMovieHumanSide, IAutoMovieVector3>;
}
