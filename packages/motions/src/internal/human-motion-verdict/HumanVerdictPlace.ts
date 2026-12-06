import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

/**
 * The action a finding lies in.
 */
export type HumanVerdictPlace = Pick<IAutoMovieMotionHumanVerdicts.IFinding, "act" | "instance">;
