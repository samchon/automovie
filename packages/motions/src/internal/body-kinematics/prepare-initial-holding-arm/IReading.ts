import type {
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IReading {
  /**
   * The nearest contact, the arm's shape first.
   */
  contact: IAutoMoviePhysicalShapePairContact;

  /**
   * The shoulder joint, world metres.
   */
  shoulder: IAutoMovieVector3;

  /**
   * The hips joint, world metres.
   */
  hips: IAutoMovieVector3;
}
