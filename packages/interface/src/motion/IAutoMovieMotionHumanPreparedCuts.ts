import type { AutoMovieMotionHumanActionKey } from "./AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanInterruptRow } from "./IAutoMovieMotionHumanInterruptRow";

/** Cuts by the other act's name or family, or by `any`. */
export type IAutoMovieMotionHumanPreparedCuts = Readonly<
  Partial<
    Record<
      AutoMovieMotionHumanActionKey | "any",
      readonly IAutoMovieMotionHumanInterruptRow[]
    >
  >
>;
