import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";

/**
 * A gait along a trajectory. With an entity the body stands on its planted
 * feet. Without one the footfalls alone are planned.
 */
export interface IAutoMovieMotionMovementLegged
  extends
    IAutoMovieMotionLegged.IProps<string, string, string>,
    Partial<
      Pick<
        IAutoMovieMotionLegged.IMove<string, string, string, string>,
        "entity" | "neck" | "tail" | "lean" | "ground"
      >
    > {
  /** The walking, trotting or running entity. */
  readonly type: "legged";

  /**
   * The share of its sound load a limb still bears, by effector, for a lame
   * animal. The head and the stances answer to it. Sound when absent.
   */
  readonly bears?: Readonly<Record<string, number>>;
}
