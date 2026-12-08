import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

/** Each hand's grip effector on a ledge. */
export const GRIP: Readonly<
  Record<AutoMovieHumanSide, IAutoMovieMotionHumanBase.ISupportEffector>
> = {
  left: { type: "hand", side: "left", surface: "grip" },
  right: { type: "hand", side: "right", surface: "grip" },
};
