import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/** A frame fixed relative to another target's frame. */
export interface IAutoMovieMotionFrameTargetOffset<
  Of = IAutoMovieMotionFrameTarget,
> {
  /** The variant. */
  type: "offset";

  /** The target the transform is taken from. */
  of: Of;

  /**
   * The offset, metres: in `of`'s frame, or in world axes at its origin
   * (`axes`).
   */
  transform: IAutoMovieRigidTransform;

  /**
   * The axes the transform is in. `of` (the default) applies it in `of`'s
   * frame. `world` applies its translation along the world axes from `of`'s
   * origin and composes its rotation after `of`'s rotation: a lift straight
   * up from a tilted prop, a setback above a mark, a hang below a shoulder.
   */
  axes?: "of" | "world";
}
