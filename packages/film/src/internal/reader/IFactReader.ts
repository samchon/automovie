import type {
  IAutoMovieShotPredicateJointAngle,
  IAutoMovieShotSpatialSelector,
  IAutoMovieVector3,
} from "@automovie/interface";

/** What a declared fact measures at one instant. A text says why it cannot be measured. */
export interface IFactReader {
  /** World point of an operand, metres. */
  point(selector: IAutoMovieShotSpatialSelector): IAutoMovieVector3 | string;

  /** Value of one axis of a joint, degrees. */
  angle(joint: IAutoMovieShotPredicateJointAngle): number | string;
}
