import type { AutoMovieMotionHumanActionKey } from "../action/AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanInterruptRow } from "../templates/interaction/IAutoMovieMotionHumanInterruptRow";

/** Cuts by the other act's name or family, or by `any`. */
export type IAutoMovieMotionHumanPreparedCuts = Readonly<
  Partial<
    Record<
      AutoMovieMotionHumanActionKey | "any",
      readonly IAutoMovieMotionHumanInterruptRow[]
    >
  >
>;
