import type { IAutoMovieCompilerReference } from "../../../compiler";
import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionCoursePath } from "./IAutoMovieMotionCoursePath";

/**
 * Members coupled one behind another at fixed distances along a path.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionSpacingCoupled {
  /** Fixed couplings. */
  readonly type: "coupled";

  /** The path and the first member's leading point on it. */
  readonly course: Pick<IAutoMovieMotionCoursePath, "path" | "run">;

  /**
   * The members, head to tail.
   *
   * @minItems 1
   */
  readonly members: readonly IAutoMovieMotionSpacingCoupled.IMember[];
}

/** Members of {@link IAutoMovieMotionSpacingCoupled}. */
export namespace IAutoMovieMotionSpacingCoupled {
  /** One member and the stretch of path it occupies. */
  export interface IMember {
    /** The displayed entity. */
    readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;

    /**
     * Path distance between its leading and trailing points, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /** Path distance to the next member, metres; 0 when absent. */
    readonly gap?: number;

    /** The entity's root in the leading frame; its origin when absent. */
    readonly mount?: IAutoMovieRigidTransform;
  }
}
