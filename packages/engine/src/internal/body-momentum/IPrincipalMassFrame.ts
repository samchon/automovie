import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IPrincipalMassFrame {
  /**
   * The principal moments in ascending order, in the tensor's unit.
   */
  moments: IAutoMovieVector3;

  /**
   * The rotation from the principal frame to the tensor's frame; its columns
   * are the moments' axes.
   */
  rotation: IAutoMovieQuaternion;
}
