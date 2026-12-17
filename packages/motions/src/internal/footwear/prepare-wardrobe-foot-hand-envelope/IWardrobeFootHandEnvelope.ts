import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IWardrobeFootHandEnvelope {
  /** Height of the fingers in the shoe frame, as entered or on a placed wrist. */
  height(
    shoe: IAutoMovieRigidTransform,
    wrist?: IAutoMovieRigidTransform,
  ): number;
  /** Lowest wrist-relative point along up or the given axis, including the shoe while carried. */
  lowest(
    rotation: IAutoMovieQuaternion,
    axis?: IAutoMovieVector3,
    carrying?: boolean,
  ): number;
}
