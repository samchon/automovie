import type { IAutoMovieMotionHumanPhasesPaced } from "./IAutoMovieMotionHumanPhasesPaced";

/**
 * How long one travel of a hand or a held tool takes: stated seconds, or a
 * pace of metres in seconds that the compiler applies to the distance it
 * measures.
 *
 * A template that leaves this optional says which law times the travel when it
 * is absent. A travel onto a target is `aimed`: the compiler derives its time
 * from the distance and the size of the target. A free travel, with no target
 * to stop on, takes the pace of the performer's `style.transport`, and is
 * refused when that is absent as well.
 *
 * @example
 *   // Travel at the pace of 0.4 m in half a second.
 *   const reach: IAutoMovieMotionHumanReachTiming = { amount: 0.4, seconds: 0.5 };
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type IAutoMovieMotionHumanReachTiming = number | IAutoMovieMotionHumanPhasesPaced.IPace;
