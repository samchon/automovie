import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IWardrobeFootHandEnvelope {
  /** Height of the fingers in the shoe frame, as entered or on a placed wrist. */
  height(shoe: IAutoMovieRigidTransform, wrist?: IAutoMovieRigidTransform): number;
  /** Minimum wrist-relative hand surface projected onto up or a supplied axis. */
  lowest(rotation: IAutoMovieQuaternion, axis?: IAutoMovieVector3): number;
}
