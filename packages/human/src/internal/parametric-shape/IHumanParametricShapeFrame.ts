import type {
  AutoMovieHumanoidBone,
  IAutoMovieRestFrame,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IHumanTangentFrameTargetDelta } from "./IHumanTangentFrameTargetDelta";
import type { IHumanNativeEditCoverage } from "./IHumanNativeEditCoverage";

/**
 * One evaluated interactive parametric frame ready to feed into
 * `IAutoMovieRenderModelInstance.applyShape` (#5154).
 *
 * Typed array buffers are owned by the session and reused across calls so
 * continuous 60 fps slider drags allocate zero large buffers.
 */
export interface IHumanParametricShapeFrame {
  /** Changed controls when a native adapter supplied this frame. */
  readonly nativeEdits?: ReadonlyMap<string, IHumanNativeEditCoverage>;

  /** Reshaped rest vertex positions in metres, packed xyz. */
  readonly positions: Float64Array;

  /** Area-weighted unit vertex normals over the fixed topology, packed xyz. */
  readonly normals: Float64Array;

  /**
   * Updated local rest transforms per humanoid bone when skeleton sync was
   * configured and segment frames or Mode-B joint offsets changed.
   */
  readonly restTransforms?: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieTransform>
  >;

  /**
   * Updated clinical rest frames per humanoid bone when skeleton sync ran.
   */
  readonly restFrames?: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
  >;

  /**
   * Tangent-frame transported morph target deltas when the master carries
   * morph targets; structurally compatible with
   * `IAutoMovieRenderShapeUpdate.morphDeltas`.
   */
  readonly morphDeltas?: readonly IHumanTangentFrameTargetDelta[];

  /** True when the frame reproduced the neutral master bit-identically. */
  readonly identity: boolean;
}
