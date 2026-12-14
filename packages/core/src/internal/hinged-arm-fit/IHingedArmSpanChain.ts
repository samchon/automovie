import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A chain's rest records the span depends on.
 */
export interface IHingedArmSpanChain {
  /**
   * Mid bone's rest offset from the chain root, in the root's bone frame,
   * metres.
   */
  midOffset: IAutoMovieVector3;

  /**
   * Mid bone's rest rotation relative to the chain root.
   */
  midRest: IAutoMovieQuaternion;

  /**
   * Effector's rest offset from the mid joint, in the mid bone's frame,
   * metres.
   */
  endOffset: IAutoMovieVector3;

  /**
   * The mid joint's flexion axis in the mid bone's frame; any length.
   */
  hinge: IAutoMovieVector3;
}
