import type { AutoMovieMotionHumanActionKey } from "../action/AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanInterruptRow } from "../templates/interaction/IAutoMovieMotionHumanInterruptRow";

/**
 * Cuts by the other act's name or family, or by `any`.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type IAutoMovieMotionHumanPreparedCuts = Readonly<
  Partial<
    Record<
      AutoMovieMotionHumanActionKey | "any",
      readonly IAutoMovieMotionHumanInterruptRow[]
    >
  >
>;
