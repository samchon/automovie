import type {
  IAutoMovieAffordance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A care point bound to the part that carries it in the neutral model.
 */
export interface IEquineCareBinding {
  /**
   * The carrying part's id.
   */
  part: string;

  /**
   * The carrying part's index among the neutral model's parts.
   */
  index: number;

  /**
   * The care point's neutral affordance.
   */
  record: IAutoMovieAffordance;

  /**
   * The carrying part's neutral translation, model metres.
   */
  origin: IAutoMovieVector3;

  /**
   * The inverse of the carrying part's neutral rotation.
   */
  inverse: IAutoMovieQuaternion;
}
