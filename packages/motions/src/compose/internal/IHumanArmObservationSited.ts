import type { IAutoMovieMotionHumanArmPlanned } from "@automovie/interface";

/*
 * What of an arm's carry its site reads: the side, the skin distance the hand
 * keeps and the contact disc.
 */
export type IHumanArmObservationSited = Pick<IAutoMovieMotionHumanArmPlanned.IPlanned, "side" | "skinDistance" | "disc">;
