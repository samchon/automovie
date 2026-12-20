import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A node in the rig's depth-first order. */
export interface IPoseFrameNode {
  /**
   * The bone's name.
   */
  name: AutoMovieHumanoidBone;

  /**
   * The parent's row, -1 for none.
   */
  parent: number;

  /**
   * The count of rows of this bone's subtree, itself included.
   */
  span: number;

  /**
   * The rest translation in the parent's frame, metres.
   */
  translation: IAutoMovieVector3;

  /**
   * The rest rotation in the parent's frame.
   */
  rotation: IAutoMovieQuaternion;
}
