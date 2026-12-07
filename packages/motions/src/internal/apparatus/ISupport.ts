import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

/** One pair of bilateral support sites and its legal exit cuts. */
export interface ISupport {
  effector: "hand" | "foot";
  kind: NonNullable<IAutoMovieMotionHumanBase.IHold["kind"]>;
  interrupts: IAutoMovieMotionHumanPreparedCuts;
}
