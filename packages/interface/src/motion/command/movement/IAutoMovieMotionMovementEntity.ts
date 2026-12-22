import type { IAutoMovieCompilerReference } from "../../../compiler";
import type { IAutoMovieMotionCourse } from "./IAutoMovieMotionCourse";
import type { IAutoMovieMotionLoad } from "./IAutoMovieMotionLoad";
import type { IAutoMovieMotionReshape } from "./IAutoMovieMotionReshape";
import type { IAutoMovieMotionTravel } from "./IAutoMovieMotionTravel";

/** An entity whose root follows a course while its joints travel. */
export interface IAutoMovieMotionMovementEntity {
  /** The entity movement. */
  readonly type: "entity";

  /** The moving rig. Absent to move a body frame without a displayed rig. */
  readonly model?: IAutoMovieCompilerReference<"model" | "supplied-model">;

  /** What the root follows. The origin when absent. */
  readonly course?: IAutoMovieMotionCourse;

  /** The driven joints. The others stay at rest or follow their coupling. */
  readonly travels?: readonly IAutoMovieMotionTravel[];

  /**
   * The shapes `model` is worked into, in film order without overlap. It keeps
   * the shape it is declared with when absent.
   */
  readonly reshapes?: readonly IAutoMovieMotionReshape[];

  /** Separate entities it takes and lets go; none when absent. */
  readonly loads?: readonly IAutoMovieMotionLoad[];

  /** The first film second; the course's and travels' first when absent. */
  readonly start?: number;

  /** The last film second; the course's and travels' last when absent. */
  readonly end?: number;
}
