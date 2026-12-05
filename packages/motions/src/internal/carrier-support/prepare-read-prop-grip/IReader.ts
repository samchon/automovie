import type { IAutoMovieMotionHumanProp, IAutoMovieRigidTransform } from "@automovie/interface";

/** What a grip reads of a prop. */
export interface IReader {
  /** The prop's named points and affordances. */
  prop: Pick<IAutoMovieMotionHumanProp, "points" | "affordances">;

  /** The prop's frame at a film second. */
  frame(t: number): Pick<IAutoMovieRigidTransform, "rotation">;
}
