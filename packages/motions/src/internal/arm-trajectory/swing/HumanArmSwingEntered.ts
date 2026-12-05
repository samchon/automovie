import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
} from "@automovie/interface";

/**
 * Each arm's room as it entered an action, by side (`of`'s `entered`).
 */
export type HumanArmSwingEntered = Readonly<
  Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmClearance.IBaseline>
  >
>;
