import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";

/**
 * Synchronized humanoid skeleton rest state derived from updated anatomical
 * segment frames for live parametric editing (#5154).
 */
export interface IHumanParametricSkeletonUpdate {
  /** Complete derived humanoid skeleton definition. */
  readonly skeleton: IAutoMovieSkeleton;

  /**
   * Local rest transform per humanoid bone, directly assignable to
   * `IAutoMovieRenderShapeUpdate.restTransforms`.
   */
  readonly restTransforms: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieTransform>
  >;

  /** Clinical rest frames mapping clinical angles into rig space. */
  readonly restFrames: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
  >;

  /** Clinical joint axes per humanoid bone. */
  readonly jointAxes: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
  >;

  /** Head-frame-transported jaw rig (`pivot`, `incisor`, and `facialJaw` in metres). */
  readonly jaw: IHumanJawRig;
}
