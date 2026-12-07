import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The contact point in prop space and its rotation from prop to socket axes. */
export interface IHumanGripContact {
  /** Socket origin in prop coordinates. */
  point: IAutoMovieVector3;

  /** Rotation from prop to socket axes. */
  rotation: IAutoMovieQuaternion;
}
