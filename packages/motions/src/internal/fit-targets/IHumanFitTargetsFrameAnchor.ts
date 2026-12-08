import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** The goal frame a target is expressed in, and the bone that carries it. */
export interface IHumanFitTargetsFrameAnchor {
  /**
   * The bone whose velocity carries the frame, when it moves.
   */
  bone: AutoMovieHumanoidBone | undefined;

  /**
   * Rotation from the world into the goal frame.
   */
  inverse: IAutoMovieQuaternion;
}
