import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Keep the admitted kneeling stance on this clock. */
export interface IAutoMovieMotionHumanPartKneel {
  /** Native operation selected by the declaration. */
  readonly type: "kneel";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IProps<string>, "phases">;
}
